import { describe, expect, it } from 'vitest';
import { EXPORT_PAYLOAD_GLOBAL, type ResumeObject } from '@resumegraph/core';
import { buildExportDocument, EXPORT_READY_EXPRESSION } from './document.js';

/**
 * The exported document, checked without a browser.
 *
 * Two properties are worth a test here, and both are security properties before
 * they are correctness ones: the document resolves nothing, and no resume text
 * can become markup.
 */

const assets = {
  js: 'globalThis.__ran = true;',
  css: '.tpl-pages{width:8.5in}',
};

const resume = (over: Partial<ResumeObject> = {}): ResumeObject =>
  ({
    name: 'Ada Lovelace',
    contact: { email: 'ada@example.com' },
    links: [],
    summary: 'Engineer.',
    skills: [],
    experience: [],
    education: [],
    certifications: [],
    ...over,
  }) as unknown as ResumeObject;

describe('buildExportDocument', () => {
  it('inlines the bundle and the stylesheet', () => {
    const html = buildExportDocument({ resume: resume() }, assets);
    expect(html).toContain(assets.js);
    expect(html).toContain(assets.css);
  });

  /*
   * The renderer must never resolve a URL. It is a browser handling a stranger's
   * document inside our project; a document that can make it fetch is a document
   * that can make it reach a metadata service or an internal address.
   */
  it('references nothing external', () => {
    const html = buildExportDocument({ resume: resume() }, assets);
    expect(html).not.toMatch(/src\s*=\s*["']https?:/i);
    expect(html).not.toMatch(/href\s*=\s*["']https?:/i);
    expect(html).not.toMatch(/url\(\s*["']?https?:/i);
    expect(html).not.toContain('@import');
  });

  /*
   * A resume is candidate-supplied text and may say anything, including the
   * characters that end a script element. If it could, the rest of the bullet
   * would be parsed as markup inside the renderer's browser.
   */
  it('cannot be escaped by a resume that contains markup', () => {
    const hostile = resume({
      name: '</script><img src=x onerror=alert(1)>',
      summary: '</SCRIPT ><svg onload=alert(2)>',
    } as Partial<ResumeObject>);

    const html = buildExportDocument({ resume: hostile }, assets);

    // No `<` from the payload survives, so no tag can be formed from it.
    const payload = html.slice(
      html.indexOf(EXPORT_PAYLOAD_GLOBAL),
      html.indexOf('</script>'),
    );
    expect(payload).not.toContain('<');
    expect(payload).toContain('\\u003c');
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<svg onload');
  });

  it('escapes the line separators that are legal in JSON but not in JavaScript', () => {
    const html = buildExportDocument(
      { resume: resume({ summary: 'a b c' } as Partial<ResumeObject>) },
      assets,
    );
    expect(html).not.toContain(' ');
    expect(html).not.toContain(' ');
    expect(html).toContain('\\u2028');
  });

  it('prints Letter with no margin of the renderer’s own', () => {
    const html = buildExportDocument({ resume: resume() }, assets);
    expect(html).toMatch(
      /@page\s*\{\s*size:\s*8\.5in 11in;\s*margin:\s*0;\s*\}/,
    );
  });

  it('waits on the state the bundle sets, not on a delay', () => {
    expect(EXPORT_READY_EXPRESSION).toContain("=== 'ready'");
  });
});
