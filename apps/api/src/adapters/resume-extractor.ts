import { isSafeLinkTarget, UnsupportedMediaTypeError } from '@cvgs/core';
import type { ResumeExtractor } from '@cvgs/core';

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

    const content = await page.getTextContent();
    const items: PositionedText[] = content.items.flatMap((raw) => {
      const item = raw as {
        str?: unknown;
        width?: unknown;
        transform?: unknown;
      };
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
        const { extractText, getDocumentProxy } = await import('unpdf');
        const pdf = await getDocumentProxy(data);
        const { text } = await extractText(pdf, { mergePages: true });
        const body = Array.isArray(text) ? text.join('\n') : text;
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
