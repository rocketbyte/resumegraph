import { readFileSync, existsSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, beforeAll } from 'vitest';
import {
  EXPORT_PAGES_GLOBAL,
  type ResumeObject,
  type ResumePresentation,
} from '@resumegraph/core';
import { createGotenbergRenderer } from '../adapters/gotenberg-renderer.js';
import type { ExportAssets } from './document.js';

/**
 * The fidelity check, against a real browser.
 *
 * Every other test in this feature runs without one, which means none of them
 * can answer the question the whole design rests on: does the document the
 * renderer prints have its pages where the editor put its sheets? Pagination is
 * a measurement of real layout — jsdom reports zero for every box — so this is
 * the only place that claim can be tested at all.
 *
 * Skipped unless a Gotenberg is reachable, so the default suite stays offline:
 *
 *   docker run --rm -p 3000:3000 gotenberg/gotenberg:8-chromium
 *   CVGS_RENDER_URL=http://localhost:3000 nx run api:test -- --run integration
 */

/*
 * Armed by its OWN variable, not by `CVGS_RENDER_URL`.
 *
 * That variable belongs in a developer's `.env` — it is how the local API finds
 * a renderer — so gating on it means this suite runs on every `nx test` and
 * FAILS whenever the container happens to be down, which is most of the time.
 * A test that needs a service running has to be asked for explicitly.
 *
 *   docker run -d --rm -p 3001:3000 gotenberg/gotenberg:8-chromium
 *   CVGS_RENDER_IT=http://localhost:3001 nx run api:test -- --run integration
 */
const RENDER_URL = process.env['CVGS_RENDER_IT'] ?? '';
const BUNDLE = join(
  __dirname,
  '../../node_modules/@resumekit/react/dist/export-bundle',
);

/**
 * Is a *Gotenberg* there — not merely something answering `/health`.
 *
 * `/health` is a common path and this app serves one of its own, so a bare
 * `res.ok` will happily green-light the API talking to itself and then fail
 * every test in this file with a 404. Checking that Chromium reports itself up
 * is the cheapest question only a Gotenberg can answer.
 */
/**
 * Assert we are talking to a *Gotenberg*, not merely to something that answers.
 *
 * `/health` is a common path and this app serves one of its own, so pointing
 * `CVGS_RENDER_URL` at the API by mistake used to green-light the run and then
 * fail every test with a 404. Chromium reporting itself up is the cheapest
 * question only a Gotenberg can answer — and it is an assertion rather than a
 * skip condition, because a URL that was supplied deliberately and does not
 * work should say so, not quietly skip.
 */
async function assertGotenberg(): Promise<void> {
  const res = await fetch(`${RENDER_URL}/health`, {
    signal: AbortSignal.timeout(3000),
  });
  const body = (await res.json()) as {
    details?: { chromium?: { status?: string } };
  };
  if (body.details?.chromium?.status !== 'up') {
    throw new Error(
      `${RENDER_URL} is not a Gotenberg with Chromium up. ` +
        'Start one: docker run -d --rm -p 3001:3000 gotenberg/gotenberg:8-chromium',
    );
  }
}

/*
 * Synchronous on purpose: `describe.skipIf` needs a boolean now, and a
 * top-level `await` is not available in this project's module target.
 */
const enabled = Boolean(RENDER_URL) && existsSync(join(BUNDLE, 'bundle.js'));

/** A résumé long enough to need several sheets, so breaks are actually decided. */
function longResume(roles: number): ResumeObject {
  return {
    name: 'Ada Lovelace',
    contact: {
      email: 'ada@example.com',
      phone: '555-0100',
      location: 'London',
    },
    links: [{ label: 'GitHub', url: 'https://github.com/example' }],
    summary:
      'Site Reliability Engineer with a decade operating large distributed ' +
      'systems, focused on latency, availability and cost.',
    skills: [
      { category: 'Infrastructure', items: ['Kubernetes', 'Terraform', 'AWS'] },
      { category: 'Languages', items: ['Go', 'TypeScript', 'Python'] },
    ],
    experience: Array.from({ length: roles }, (_, i) => ({
      company: `Company ${i + 1}`,
      title: 'Site Reliability Engineer',
      start: `${2010 + i}-01`,
      end: `${2011 + i}-01`,
      location: 'London',
      bullets: [
        'Operated production Kubernetes clusters serving 40M requests a day.',
        'Cut p99 latency 38% by reworking the connection pool and retry budget.',
        'Reduced monthly infrastructure spend by $180K through right-sizing.',
        'Led the on-call rotation for a team of nine engineers.',
      ],
      tech: ['Kubernetes', 'Go', 'Terraform'],
    })),
    education: [
      {
        school: 'University of London',
        degree: 'BSc Mathematics',
        start: '2006-09',
        end: '2010-06',
      },
    ],
    certifications: [],
  } as unknown as ResumeObject;
}

describe.skipIf(!enabled)('render against a real browser', () => {
  let assets: ExportAssets;
  let out: string;

  beforeAll(async () => {
    await assertGotenberg();
    assets = {
      js: readFileSync(join(BUNDLE, 'bundle.js'), 'utf8'),
      css: readFileSync(join(BUNDLE, 'bundle.css'), 'utf8'),
    };
    out = mkdtempSync(join(tmpdir(), 'cvgs-export-'));
  });

  const renderer = () =>
    createGotenbergRenderer({ url: RENDER_URL, imageDigest: 'local' }, assets);

  async function renderTo(
    name: string,
    resume: ResumeObject,
    presentation?: ResumePresentation,
  ): Promise<string> {
    const { pdf } = await renderer().render({ resume, presentation });
    const path = join(out, name);
    writeFileSync(path, pdf);
    return path;
  }

  const info = (path: string) =>
    execFileSync('pdfinfo', [path], { encoding: 'utf8' });
  /*
   * Without `-layout`. That flag reconstructs visual columns and pads the
   * output with whitespace; what an ATS reads is the document's own text order,
   * which is what plain extraction gives.
   */
  const text = (path: string) =>
    execFileSync('pdftotext', [path, '-'], { encoding: 'utf8' });
  const fonts = (path: string) =>
    execFileSync('pdffonts', [path], { encoding: 'utf8' });

  /** Every page's text box, in inches from the paper's edges. */
  function pageBoxes(path: string): { left: number; top: number }[] {
    const xml = join(out, 'boxes.xml');
    execFileSync('pdftotext', ['-bbox', path, xml]);
    return [
      ...readFileSync(xml, 'utf8').matchAll(
        /<page width="[\d.]+" height="[\d.]+">([\s\S]*?)<\/page>/g,
      ),
    ]
      .map((page) => [
        ...page[1].matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)"[^>]*>/g),
      ])
      .filter((words) => words.length > 0)
      .map((words) => ({
        left: Math.min(...words.map((w) => Number(w[1]))) / 72,
        top: Math.min(...words.map((w) => Number(w[2]))) / 72,
      }));
  }

  it('produces a PDF at all', async () => {
    const path = await renderTo('one.pdf', longResume(1));
    expect(readFileSync(path).subarray(0, 5).toString()).toBe('%PDF-');
  }, 60_000);

  /*
   * The ATS promise. An export that renders the résumé as an image would pass
   * every other test in this file and fail the only reader that matters.
   */
  it('carries a real text layer, in reading order', async () => {
    const path = await renderTo('text.pdf', longResume(2));
    const extracted = text(path);

    // Uppercase: the template sets `text-transform`, and extraction reports
    // what was drawn rather than what the résumé stored.
    expect(extracted).toContain('ADA LOVELACE');
    expect(extracted).toContain('Site Reliability Engineer');
    expect(extracted).toContain('Operated production Kubernetes clusters');
    expect(extracted).toContain('Kubernetes');

    // Reading order: the name precedes the first role, which precedes education.
    expect(extracted.indexOf('ADA LOVELACE')).toBeLessThan(
      extracted.indexOf('Company 1'),
    );
    expect(extracted.indexOf('Company 1')).toBeLessThan(
      extracted.indexOf('University of London'),
    );
  }, 60_000);

  it('prints US Letter', async () => {
    const path = await renderTo('letter.pdf', longResume(1));
    // 8.5in x 11in at 72pt/in = 612 x 792.
    expect(info(path)).toMatch(/Page size:\s+612(\.\d+)? x 792(\.\d+)? pts/);
  }, 60_000);

  /*
   * THE fidelity check: the printed page count equals the sheet count the
   * paginator computed in the page. If the browser were breaking pages by its
   * own `break-*` rules rather than following the pushed margins, these would
   * diverge as soon as the document needed more than one sheet.
   */
  it('prints exactly the sheets the paginator planned', async () => {
    for (const roles of [1, 3, 6]) {
      const resume = longResume(roles);
      const path = await renderTo(`pages-${roles}.pdf`, resume);
      const printed = Number(/Pages:\s+(\d+)/.exec(info(path))?.[1]);

      // What the document itself decided, read back out of the same render.
      const planned = await plannedPages(resume);

      expect(
        printed,
        `${roles} roles: printed ${printed}, paginator planned ${planned}`,
      ).toBe(planned);
      expect(printed).toBeGreaterThanOrEqual(1);
    }
  }, 180_000);

  /*
   * The product's own typeface, in a document whose owner never chose one.
   *
   * This is the case that was silently broken: with no `font` in the stored
   * style nothing sets the template's font variable inline, so its CSS default
   * draws the document. While that default named only system families the file
   * came out in whatever the *renderer's host* had installed — Liberation Sans
   * in the container, Helvetica Neue on the candidate's Mac — so screen and
   * file disagreed for every résumé that had not opened the typeface control.
   * `pdffonts` is the only place that shows it: the document looks fine.
   */
  it('draws a default document in the supplied face, not the host’s', async () => {
    const path = await renderTo('default-font.pdf', longResume(1));
    const embedded = fonts(path);

    expect(embedded).toMatch(/Tinos/);
    expect(embedded).not.toMatch(/Liberation/);
    expect(embedded).not.toMatch(/DejaVu/);
  }, 60_000);

  it('honours an explicitly chosen typeface', async () => {
    const path = await renderTo('chosen-font.pdf', longResume(1), {
      template_id: 'harvard',
      edits: [],
      style: { font: 'garamond', ink: 'ink', scale: 1 },
      updated_at: '2026-09-02T00:00:00Z',
    } as unknown as ResumePresentation);

    expect(fonts(path)).toMatch(/EBGaramond/i);
  }, 60_000);

  /*
   * Every page begins where the first one does.
   *
   * The bug this exists for: the paginator positioned continuation blocks
   * correctly — measured in the page at exactly `pitch + PAGE_MARGIN` — and the
   * printed result still put page two's first line 0.064in from the paper's
   * edge, against 0.593in on page one. CSS fragmentation truncates a margin at
   * a page break, and a box's padding reaches only its first fragment, so the
   * page's inner margin simply vanished on every page after the first.
   *
   * Page COUNT was right throughout, which is why the fidelity test above did
   * not catch it: a document can break in all the right places and still be
   * laid out wrongly on the page. This measures position, not just count.
   */
  it('gives every page the same margins, not just the first', async () => {
    // Long enough for several CONTINUATION pages: the bug only shows after the
    // first, and one continuation could pass by luck.
    const path = await renderTo('margins.pdf', longResume(14));
    const boxes = pageBoxes(path);

    expect(boxes.length).toBeGreaterThanOrEqual(3);
    const [first] = boxes;
    for (const [index, box] of boxes.entries()) {
      expect(box.left, `page ${index + 1} left margin`).toBeCloseTo(
        first.left,
        1,
      );
      /*
       * A quarter inch of slack, and the number is chosen rather than tuned.
       * This measures the first WORD, not the first element, so a page opened
       * by a block with internal leading legitimately reads lower than one
       * opened by a bare heading — 0.107in on a fixture measured here. The
       * defect being guarded against was 0.53in, so the band is wide enough to
       * admit real layout and far too narrow to admit the bug.
       */
      expect(
        Math.abs(box.top - first.top),
        `page ${index + 1} top margin (${box.top.toFixed(3)}in vs ${first.top.toFixed(3)}in)`,
      ).toBeLessThan(0.25);
      /*
       * The sharp one. A page whose text is flush against the paper's edge is
       * the exact signature of the fragmentation bug, and no legitimate layout
       * produces it.
       */
      expect(box.top, `page ${index + 1} top margin`).toBeGreaterThan(0.35);
    }
  }, 120_000);

  it('is deterministic at a fixed renderer version', async () => {
    const resume = longResume(3);
    const a = readFileSync(await renderTo('a.pdf', resume));
    const b = readFileSync(await renderTo('b.pdf', resume));
    // PDFs carry a creation date, so compare the page count and text rather
    // than the bytes — the property that matters is that the document is the
    // same document, not that the file is byte-identical.
    expect(text(join(out, 'a.pdf'))).toBe(text(join(out, 'b.pdf')));
    expect(Math.abs(a.length - b.length)).toBeLessThan(2048);
  }, 120_000);

  /**
   * Asks the document what it decided, by rendering the same HTML with a page
   * that reports the paginator's answer instead of printing.
   */
  async function plannedPages(resume: ResumeObject): Promise<number> {
    const { buildExportDocument } = await import('./document.js');
    const html = buildExportDocument({ resume }, assets).replace(
      '</body>',
      `<script>
         (function poll(){
           if (window.${EXPORT_PAGES_GLOBAL}) {
             document.title = 'PAGES:' + window.${EXPORT_PAGES_GLOBAL};
             return;
           }
           setTimeout(poll, 20);
         })();
       </script></body>`,
    );
    const form = new FormData();
    form.append('files', new Blob([html], { type: 'text/html' }), 'index.html');
    form.append('waitForExpression', "document.title.startsWith('PAGES:')");
    form.append('preferCssPageSize', 'true');
    form.append('emulatedMediaType', 'print');
    const res = await fetch(`${RENDER_URL}/forms/chromium/convert/html`, {
      method: 'POST',
      body: form,
      headers: { 'Gotenberg-Request-Timeout': '30' },
    });
    if (!res.ok) throw new Error(`planned-pages render failed: ${res.status}`);
    const path = join(out, 'planned.pdf');
    writeFileSync(path, new Uint8Array(await res.arrayBuffer()));
    const title = /Title:\s+PAGES:(\d+)/.exec(info(path));
    if (!title) throw new Error('document never reported a page count');
    return Number(title[1]);
  }
});
