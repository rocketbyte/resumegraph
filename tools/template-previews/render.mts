/*
 * Preview images for the template picker (#154).
 *
 *   pnpm exec tsx tools/template-previews/render.mts [template …]
 *
 * Each template is rendered by `@resumekit/react/static` with a sample resume
 * suited to it (`samples.mts`), trimmed until it fills exactly one page at the
 * template's real page size (US Letter), and
 * photographed in Chrome at a reduced scale, so the text is the page's own,
 * shrunk the way a printed page looks from a distance rather than enlarged to
 * be legible. The first page only, as a WebP beside the template's thumbnail:
 * `apps/web/src/features/template/templates/<id>/preview.webp`.
 *
 * Re-run after upgrading `@resumekit/react`, so the pictures follow the
 * templates. Needs Google Chrome and `cwebp`. Everyone in them is invented.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import type { RenderStatic } from '@resumekit/react/static';
import type { ResumeObject } from '@resumegraph/core';
import { SAMPLE_FOR } from './samples.mjs';

const ROOT = resolve(import.meta.dirname, '../..');
const WEB = join(ROOT, 'apps/web');
const OUT = join(WEB, 'src/features/template/templates');

/* Resolved from the web app, which pins the exact catalog version. */
const fromWeb = createRequire(join(WEB, 'package.json'));
const KIT = dirname(fromWeb.resolve('@resumekit/react/package.json'));
const { renderStatic } = fromWeb('@resumekit/react/static') as {
  renderStatic: RenderStatic;
};

/** US Letter at CSS pixels: every template is 8.5in × 11in. */
const PAGE = { width: 816, height: 1056 };
/** The image's width in pixels: sharp at twice a picker card's width. */
const WIDTH = 480;
const QUALITY = 88;

const ids = readdirSync(join(KIT, 'dist/static/templates'))
  .filter((f) => f.endsWith('.css'))
  .map((f) => f.replace(/\.css$/, ''))
  .filter((id) => process.argv.length <= 2 || process.argv.includes(id))
  .sort();

/** The bottom of the last line of text a page may hold: its bottom margin kept. */
const FLOOR = PAGE.height - 44;

function sampleFor(id: string): ResumeObject {
  const sample = SAMPLE_FOR[id];
  if (!sample) throw new Error(`no sample resume for template "${id}"`);
  return structuredClone(sample);
}

/**
 * Takes away the least important thing left, so the page keeps its shape as
 * it shrinks: a course, a volunteering entry, an award, then the oldest role's extra bullets, then a
 * certification or a language, then the oldest role. False when nothing is
 * left to take.
 */
function trim(r: ResumeObject): boolean {
  const extra = r.custom_sections[0];
  if (r.courses.length > 0) return (void r.courses.pop(), true);
  if (extra) {
    if (extra.entries.length > 1) return (void extra.entries.pop(), true);
    return (void r.custom_sections.pop(), true);
  }
  if (r.achievements.length > 0) return (void r.achievements.pop(), true);
  for (const role of [...r.experience].reverse())
    if (role.bullets.length > 2) return (void role.bullets.pop(), true);
  if (r.languages.length > 1) return (void r.languages.pop(), true);
  if (r.certifications.length > 1) return (void r.certifications.pop(), true);
  if (r.education.length > 1) return (void r.education.pop(), true);
  if (r.experience.length > 2) return (void r.experience.pop(), true);
  for (const role of [...r.experience].reverse())
    if (role.bullets.length > 1) return (void role.bullets.pop(), true);
  return false;
}

function page(id: string, resume: ResumeObject): string {
  const css = (path: string) =>
    `<link rel="stylesheet" href="${pathToFileURL(join(KIT, 'dist', path))}">`;
  const paper = renderStatic(id as never, resume, {
    language: 'en',
    picture: true,
  });
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
${css('fonts/fonts.css')}${css('static/templates.css')}${css(`static/templates/${id}.css`)}
<style>
  html, body { margin: 0; background: #fff; }
  .sheet { width: ${PAGE.width}px; height: ${PAGE.height}px; overflow: hidden; background: #fff; }
</style></head><body><div class="sheet">${paper}</div></body></html>`;
}

/** How far down the page its text reaches, in CSS pixels. */
const textBottom = () =>
  Math.max(
    0,
    ...[...document.querySelectorAll('.sheet .tpl-text')].map(
      (el) => el.getBoundingClientRect().bottom,
    ),
  );

const work = mkdtempSync(join(tmpdir(), 'template-previews-'));
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const context = await browser.newContext({
    viewport: PAGE,
    deviceScaleFactor: WIDTH / PAGE.width,
  });
  const tab = await context.newPage();
  for (const id of ids) {
    const html = join(work, `${id}.html`);
    const png = join(work, `${id}.png`);
    const resume = sampleFor(id);
    let bottom = Infinity;
    for (;;) {
      writeFileSync(html, page(id, resume));
      await tab.goto(pathToFileURL(html).href, { waitUntil: 'load' });
      await tab.evaluate(() => document.fonts.ready.then(() => undefined));
      bottom = await tab.evaluate(textBottom);
      if (bottom <= FLOOR || !trim(resume)) break;
    }
    await tab
      .locator('.sheet')
      .screenshot({ path: png, animations: 'disabled' });
    const webp = join(OUT, id, 'preview.webp');
    execFileSync('cwebp', [
      '-quiet',
      '-q',
      String(QUALITY),
      '-m',
      '6',
      png,
      '-o',
      webp,
    ]);
    const fill = Math.round((bottom / PAGE.height) * 100);
    console.log(
      `${id}: text to ${fill}% of the page → ${webp.slice(ROOT.length + 1)}`,
    );
  }
} finally {
  await browser.close();
  rmSync(work, { recursive: true, force: true });
}
