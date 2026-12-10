/*
 * Preview images for the template picker (#154), and the marketing gallery's.
 *
 *   pnpm exec tsx tools/template-previews/render.mts [template …]
 *   pnpm exec tsx tools/template-previews/render.mts --site [template …]
 *
 * Each template is rendered by `@resumekit/static` with a sample resume
 * suited to it (`samples.mts`), trimmed until it fills exactly one page at the
 * template's real page size (US Letter), and
 * photographed in Chrome at a reduced scale, so the text is the page's own,
 * shrunk the way a printed page looks from a distance rather than enlarged to
 * be legible. The first page only, as a WebP beside the template's thumbnail:
 * `apps/web/src/features/template/templates/<id>/preview.webp`.
 *
 * `--site` photographs the landing page's gallery instead: the templates it
 * shows (`gallery/previews.en.ts`), 640 pixels wide so they stay sharp on a
 * high-density screen. English uses the picker's sample, so the landing page
 * shows the picture the app does; Spanish uses the same person written in
 * Spanish (`samples.es.mts`), with Spanish headings. Written to `apps/marketing/public` under
 * `templateImagePath` (`apps/marketing/src/shots.ts`): bump its version first.
 *
 * Re-run both after upgrading resumekit, so the pictures follow the
 * templates. Needs Google Chrome and `cwebp`. Everyone in them is invented.
 */
import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
  statSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import type { RenderStatic } from '@resumekit/static';
import type { ResumeObject } from '@resumegraph/core';
import { SAMPLE_FOR } from './samples.mjs';
import { PREVIEWS_EN } from '../../apps/marketing/src/gallery/previews.en.js';
import { SAMPLE_FOR_ES } from './samples.es.mjs';
import {
  TEMPLATE_IMAGE_SIZE,
  templateImagePath,
} from '../../apps/marketing/src/shots.js';

const ROOT = resolve(import.meta.dirname, '../..');
const WEB = join(ROOT, 'apps/web');
const OUT = join(WEB, 'src/features/template/templates');
const SITE = join(ROOT, 'apps/marketing/public');

/*
 * Resolved from the apps that depend on them, which pin the exact catalog
 * version: the typefaces from the web app's `@resumekit/react`, the renderer
 * and its pruned stylesheets from the marketing site's `@resumekit/static`.
 */
const fromWeb = createRequire(join(WEB, 'package.json'));
const fromSite = createRequire(join(ROOT, 'apps/marketing/package.json'));
const KIT = dirname(fromWeb.resolve('@resumekit/react/package.json'));
const STATIC = dirname(fromSite.resolve('@resumekit/static/package.json'));
const { renderStatic } = fromSite('@resumekit/static') as {
  renderStatic: RenderStatic;
};

/** US Letter at CSS pixels: every template is 8.5in × 11in. */
const PAGE = { width: 816, height: 1056 };
/** The image's width in pixels: sharp at twice a picker card's width. */
const WIDTH = 480;
const QUALITY = 88;
/** The size `render.spec.ts` allows a gallery photograph. */
const MAX_SITE_BYTES = 64 * 1024;

const args = process.argv.slice(2);
const site = args.includes('--site');
const only = args.filter((a) => a !== '--site');
const wanted = (id: string) => only.length === 0 || only.includes(id);

const ids = readdirSync(join(STATIC, 'dist/templates'))
  .filter((f) => f.endsWith('.css'))
  .map((f) => f.replace(/\.css$/, ''))
  .filter(wanted)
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

function page(id: string, resume: ResumeObject, language: string): string {
  const css = (file: string) =>
    `<link rel="stylesheet" href="${pathToFileURL(file)}">`;
  const paper = renderStatic(id as never, resume, {
    language,
    picture: true,
  });
  return `<!doctype html><html lang="${language}"><head><meta charset="utf-8">
${css(join(KIT, 'dist/fonts/fonts.css'))}${css(join(STATIC, 'dist/templates.css'))}${css(join(STATIC, `dist/templates/${id}.css`))}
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

/** One picture to take: a template, the resume in it, and where it goes. */
interface Job {
  id: string;
  resume: ResumeObject;
  language: string;
  out: string;
}

/** Fills each page by trimming, photographs it `width` pixels wide, writes a WebP. */
async function photograph(jobs: Job[], width: number): Promise<void> {
  const work = mkdtempSync(join(tmpdir(), 'template-previews-'));
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const context = await browser.newContext({
      viewport: PAGE,
      deviceScaleFactor: width / PAGE.width,
    });
    const tab = await context.newPage();
    for (const { id, resume, language, out } of jobs) {
      const html = join(work, `${id}-${language}.html`);
      const png = join(work, `${id}-${language}.png`);
      let bottom = Infinity;
      for (;;) {
        writeFileSync(html, page(id, resume, language));
        await tab.goto(pathToFileURL(html).href, { waitUntil: 'load' });
        await tab.evaluate(() => document.fonts.ready.then(() => undefined));
        bottom = await tab.evaluate(textBottom);
        if (bottom <= FLOOR || !trim(resume)) break;
      }
      await tab
        .locator('.sheet')
        .screenshot({ path: png, animations: 'disabled' });
      mkdirSync(dirname(out), { recursive: true });
      // The site holds each photograph to 64 KB: a dense page (Blueprint's
      // grid) steps the quality down until it fits rather than failing.
      for (let q = QUALITY; ; q -= 4) {
        execFileSync('cwebp', [
          '-quiet',
          '-q',
          String(q),
          '-m',
          '6',
          png,
          '-o',
          out,
        ]);
        if (!site || statSync(out).size <= MAX_SITE_BYTES || q <= 50) break;
      }
      const fill = Math.round((bottom / PAGE.height) * 100);
      console.log(
        `${id} (${language}): text to ${fill}% of the page → ${out.slice(ROOT.length + 1)}`,
      );
    }
  } finally {
    await browser.close();
    rmSync(work, { recursive: true, force: true });
  }
}

if (site) {
  const shown = Object.keys(PREVIEWS_EN).filter(wanted);
  const jobs = shown.flatMap((id): Job[] => {
    const es = SAMPLE_FOR_ES[id];
    if (!es) throw new Error(`no Spanish sample for "${id}"`);
    return [
      {
        id,
        resume: sampleFor(id),
        language: 'en',
        out: join(SITE, `.${templateImagePath(id, 'en')}`),
      },
      {
        id,
        resume: structuredClone(es),
        language: 'es',
        out: join(SITE, `.${templateImagePath(id, 'es')}`),
      },
    ];
  });
  await photograph(jobs, TEMPLATE_IMAGE_SIZE.width);
} else {
  await photograph(
    ids.map((id) => ({
      id,
      resume: sampleFor(id),
      language: 'en',
      out: join(OUT, id, 'preview.webp'),
    })),
    WIDTH,
  );
}
