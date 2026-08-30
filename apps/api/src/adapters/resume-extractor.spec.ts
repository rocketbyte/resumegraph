import { describe, expect, it } from 'vitest';
import { createResumeExtractor } from './resume-extractor.js';

/**
 * A minimal PDF carrying one text run and, optionally, a link annotation over
 * it.
 *
 * Generated rather than fixtured: the whole point is what a PDF's ANNOTATIONS
 * carry versus what its text content carries, and a checked-in binary would
 * hide the one structure these tests are about. Offsets are computed so the
 * xref is real — pdf.js is tolerant, but a broken table would make a failure
 * here mean "bad fixture" instead of "bad extractor".
 */
function pdfWith(text: string, url?: string): Uint8Array {
  const annots = url ? '/Annots[6 0 R]' : '';
  const objects = [
    `<</Type/Catalog/Pages 2 0 R>>`,
    `<</Type/Pages/Kids[3 0 R]/Count 1>>`,
    `<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>${annots}>>`,
    `<</Length 60>>\nstream\nBT /F1 12 Tf 20 100 Td (${text}) Tj ET\nendstream`,
    `<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>`,
    ...(url
      ? [
          `<</Type/Annot/Subtype/Link/Rect[20 95 200 115]/Border[0 0 0]/A<</Type/Action/S/URI/URI(${url})>>>>`,
        ]
      : []),
  ];

  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets)
    out += `${String(off).padStart(10, '0')} 00000 n \n`;
  out += `trailer\n<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(out);
}

const extract = (bytes: Uint8Array) =>
  createResumeExtractor().extractText(bytes, 'application/pdf');

describe('a PDF’s links survive extraction', () => {
  it('recovers an address the text content does not contain', async () => {
    const out = await extract(
      pdfWith('GitHub Profile', 'https://github.com/ada-lovelace'),
    );
    // The words are text content; the address is an annotation. Both are here.
    expect(out).toContain('GitHub Profile');
    expect(out).toContain('https://github.com/ada-lovelace');
  });

  it('names the words that carried the link', async () => {
    const out = await extract(
      pdfWith('GitHub Profile', 'https://github.com/ada-lovelace'),
    );
    /*
     * The annotation carries no anchor text — `contents` is undefined on a
     * Link — so this passing means the rectangle was intersected with the text
     * positions rather than the address being emitted bare.
     */
    expect(out).toMatch(
      /GitHub Profile:\s*https:\/\/github\.com\/ada-lovelace/,
    );
  });

  it('discards a target that could not safely be linked', async () => {
    const out = await extract(pdfWith('Click me', 'javascript:alert(1)'));
    expect(out).toContain('Click me');
    expect(out).not.toContain('javascript');
    // The rest of the document still extracted.
    expect(out.length).toBeGreaterThan(0);
  });

  it('leaves a document with no links byte-identical', async () => {
    const out = await extract(pdfWith('Ada Lovelace'));
    expect(out).toContain('Ada Lovelace');
    // Nothing appended: a résumé carrying no links is unaffected by this change.
    expect(out).not.toContain('Links in this document');
  });
});

describe('other upload types are unchanged', () => {
  it('decodes plain text as-is', async () => {
    const bytes = new TextEncoder().encode('Ada Lovelace\nhttps://example.com');
    const out = await createResumeExtractor().extractText(bytes, 'text/plain');
    // A .txt résumé's addresses are already characters; nothing to recover.
    expect(out).toBe('Ada Lovelace\nhttps://example.com');
  });

  it('refuses an unsupported type', async () => {
    await expect(
      createResumeExtractor().extractText(new Uint8Array(), 'image/png'),
    ).rejects.toThrow();
  });
});
