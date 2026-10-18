import { isSafeLinkTarget, UnsupportedMediaTypeError } from '@resumegraph/core';
import type { ResumeExtractor } from '@resumegraph/core';

/**
 * A link recovered from a PDF: where it points, and the words that carried it.
 */
interface RecoveredLink {
  url: string;
  /** The words the link covered, or empty when it covered no text. */
  label: string;
}

/** A pdf.js text item, reduced to what locating it needs. */
interface PositionedText {
  str: string;
  x: number;
  y: number;
  width: number;
}

/**
 * Whether a text item sits inside an annotation's rectangle.
 *
 * The item's transform gives its ORIGIN — the left end of its baseline — so the
 * test is on that point plus the item's own width, not on a full glyph box.
 * pdf.js rectangles are `[x0, y0, x1, y1]` in PDF user space with y increasing
 * upward, and are not guaranteed to arrive normalised, hence the min/max.
 */
function covers(rect: number[], item: PositionedText): boolean {
  const [ax, ay, bx, by] = rect;
  const left = Math.min(ax, bx);
  const right = Math.max(ax, bx);
  const bottom = Math.min(ay, by);
  const top = Math.max(ay, by);
  const midX = item.x + item.width / 2;
  return midX >= left && midX <= right && item.y >= bottom && item.y <= top;
}

/**
 * The links a PDF carries, which its TEXT CONTENT does not.
 *
 * A hyperlink in a PDF is an `/Annots` entry with a `/URI` action and a
 * rectangle — never a character in the page's text. `extractText` therefore
 * loses every address in the document, which is why an uploaded résumé whose
 * "GitHub" is a link arrived here as the bare word.
 *
 * The annotation does not carry the anchor text either: `contents` is undefined
 * on a Link. What it carries is the rectangle, and the text items carry their
 * positions, so the words under a link are recovered by intersecting the two.
 */
async function recoverLinks(pdf: {
  numPages: number;
  getPage(n: number): Promise<{
    getAnnotations(): Promise<Record<string, unknown>[]>;
    getTextContent(): Promise<{ items: unknown[] }>;
  }>;
}): Promise<RecoveredLink[]> {
  /* Keyed by address: one link, however many places point at it. */
  const found = new Map<string, RecoveredLink>();

  for (let n = 1; n <= pdf.numPages; n += 1) {
    const page = await pdf.getPage(n);
    const annotations = await page.getAnnotations();
    const links = annotations.filter(
      (a) => a['subtype'] === 'Link' && typeof a['url'] === 'string',
    );
    if (links.length === 0) continue;

    const items: PositionedText[] = positioned(await page.getTextContent());

    for (const annotation of links) {
      const url = String(annotation['url']).trim();
      /*
       * The SAME boundary the editor enforces. A résumé is exported and
       * reopened elsewhere, so a `javascript:` target is a script-injection
       * vector wherever it entered from — including a file somebody uploaded.
       * Dropped rather than repaired: guessing what a malformed address meant
       * is inventing one.
       */
      if (!isSafeLinkTarget(url) || found.has(url)) continue;

      const rect = annotation['rect'];
      const label = Array.isArray(rect)
        ? items
            .filter((item) => covers(rect as number[], item))
            .map((item) => item.str)
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim()
        : '';
      found.set(url, { url, label });
    }
  }

  return [...found.values()];
}

/**
 * The recovered links, as text the writer can read.
 *
 * Appended to the extracted text rather than threaded through the intake
 * response, the run contract and the writer's input as a fourth schema. The
 * text already travels that whole path and is never displayed — `useRun` posts
 * it straight back to `createRun` — so carrying the fact it can already hold
 * costs three schema changes less.
 *
 * Labelled, because an address on its own tells the writer nothing about which
 * part of the résumé it belongs to.
 */
function linksAsText(links: RecoveredLink[]): string {
  if (links.length === 0) return '';
  const lines = links.map(({ url, label }) =>
    label.length > 0 ? `${label}: ${url}` : url,
  );
  return `\n\nLinks in this document:\n${lines.join('\n')}`;
}

/**
 * How far apart two baselines may sit and still be the same line.
 *
 * Not zero: a line mixing sizes or a superscript puts its items on baselines a
 * fraction apart, and a bold run is often emitted with a baseline that differs
 * in the last decimal. Two user-space units is well under a line's leading at
 * any résumé font size and well over that jitter.
 */
const SAME_LINE = 2;

/**
 * How wide a horizontal gap has to be before it reads as a COLUMN break rather
 * than a word space, as a multiple of the run's own average character width.
 */
const COLUMN_GAP = 2.5;

/**
 * How wide a gap has to be to be a WORD SPACE at all, in the same units.
 *
 * Not "greater than zero": adjacent runs are routinely emitted a hair apart by
 * kerning and by the producer's own rounding, and treating any positive gap as
 * a space put one inside `ssss:` — turning a skills label into `ssss :`. A
 * quarter of a character is far below a real space and far above that jitter.
 */
const WORD_GAP = 0.25;

/**
 * One page's text, with its LINES intact.
 *
 * ## Why this exists
 *
 * `unpdf`'s `extractText` returns a page as one flat string: every line break
 * in the document becomes a space. A résumé carries almost all of its structure
 * in exactly those breaks, so what reached the model was one 500-character
 * paragraph in which the name, the headline, the contact line and every section
 * heading ran together — `Apple 2026-10 – Present Principal Software Engineer
 * EDUCATION Escuela de Organizacion Industrial Madrid, Spain Master, Computer
 * Science`. No reader could parse that reliably, and the model did not: it took
 * the candidate's city as their name, attached no bullets to the one role, and
 * found no dates for the degree.
 *
 * The positions were there the whole time. `recoverLinks` below already reads
 * each item's transform to work out which words a link covers; this uses the
 * same numbers to work out which words share a line.
 *
 * ## How
 *
 * Items are grouped by baseline (`y`, within {@link SAME_LINE}), each group is
 * ordered left to right, and the groups are emitted top to bottom — PDF user
 * space has `y` increasing UPWARD, hence the descending sort.
 *
 * A wide horizontal gap becomes TWO spaces rather than one. Résumés are full of
 * right-aligned dates and locations, and `Apple    2026-10 – Present` says
 * "two fields" where `Apple 2026-10 – Present` reads as one. It is a hint, not
 * a structure: nothing downstream parses it, and a producer that lays out
 * differently loses the hint rather than gaining a wrong one.
 */
function linesFrom(items: readonly PositionedText[]): string[] {
  const usable = items.filter((i) => i.str.trim().length > 0);
  if (usable.length === 0) return [];

  const rows: PositionedText[][] = [];
  for (const item of [...usable].sort((a, b) => b.y - a.y)) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - item.y) <= SAME_LINE) row.push(item);
    else rows.push([item]);
  }

  return rows.map((row) => {
    const ordered = [...row].sort((a, b) => a.x - b.x);
    let line = '';
    let prev: PositionedText | null = null;
    for (const item of ordered) {
      if (prev) {
        const gap = item.x - (prev.x + prev.width);
        /* The run's own average character width, so the threshold scales with
           the font rather than assuming one. */
        const unit = prev.width / Math.max(prev.str.length, 1);
        line +=
          gap > unit * COLUMN_GAP ? '  ' : gap > unit * WORD_GAP ? ' ' : '';
      }
      line += item.str;
      prev = item;
    }
    return line.replace(/[ \t]+$/, '');
  });
}

/** Every text item on a page, with the position each was drawn at. */
function positioned(content: { items: readonly unknown[] }): PositionedText[] {
  return content.items.flatMap((raw) => {
    const item = raw as { str?: unknown; width?: unknown; transform?: unknown };
    const transform = item.transform;
    if (typeof item.str !== 'string' || !Array.isArray(transform)) return [];
    return [
      {
        str: item.str,
        x: Number(transform[4]),
        y: Number(transform[5]),
        width: typeof item.width === 'number' ? item.width : 0,
      },
    ];
  });
}

/**
 * Extracts text from resume uploads: `text/plain` decodes UTF-8; `application/pdf`
 * uses `unpdf` (serverless-friendly, no native deps), loaded lazily so the text
 * path stays light. Unsupported types throw a typed error.
 *
 * A PDF's LINKS are recovered too — see `recoverLinks`. A plain-text résumé
 * needs no equivalent: its addresses are already characters in the file.
 */
export function createResumeExtractor(): ResumeExtractor {
  return {
    async extractText(data: Uint8Array, contentType: string): Promise<string> {
      if (contentType === 'text/plain') {
        return new TextDecoder().decode(data);
      }
      if (contentType === 'application/pdf') {
        const { getDocumentProxy } = await import('unpdf');
        const pdf = await getDocumentProxy(data);
        /*
         * Built from the items' POSITIONS rather than from `extractText`, which
         * returns a page as one flat string and loses every line break in it.
         * See `linesFrom` for what that cost.
         */
        const pages: string[] = [];
        for (let n = 1; n <= pdf.numPages; n += 1) {
          const page = await pdf.getPage(n);
          pages.push(
            linesFrom(positioned(await page.getTextContent())).join('\n'),
          );
        }
        const body = pages.join('\n\n');
        /*
         * A document with no links extracts to exactly its text content, so
         * this change is invisible to every résumé that carries none.
         */
        const links = await recoverLinks(
          pdf as unknown as Parameters<typeof recoverLinks>[0],
        );
        return body + linksAsText(links);
      }
      throw new UnsupportedMediaTypeError(contentType);
    },
  };
}
