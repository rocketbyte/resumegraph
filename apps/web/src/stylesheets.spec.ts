import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

/**
 * Every stylesheet is reachable from the code.
 *
 * This exists because of a defect that shipped and that nothing caught. `#48`
 * deleted `ActionBar.tsx`, which was the only module importing what was then
 * `toolbar.css`. The classes stayed in the markup, the file stayed on disk, and
 * every rule in it silently stopped applying: ink swatches rendered as 16×6px
 * unstyled buttons, the stepper and segmented controls lost their sizing, and
 * `sr-only` text — including the save-state announcement — became visible.
 *
 * Nothing failed. Types cannot see CSS, lint cannot see a deleted import's
 * consequences, and no test asserts that a rule was expected to apply. The only
 * checkable invariant is the one below: a stylesheet in this app is imported by
 * something.
 *
 * It does NOT check that individual classes are styled — that would need a real
 * browser and would be brittle. It checks the failure that actually happened.
 */

const SRC = resolve(process.cwd(), 'src');
const SRC_FALLBACK = resolve(process.cwd(), 'apps/web/src');
const root = existsSync(SRC) ? SRC : SRC_FALLBACK;

function walk(dir: string, hit: (path: string) => void): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, hit);
    else hit(path);
  }
}

describe('stylesheets', () => {
  it('are all imported by something', () => {
    const sheets: string[] = [];
    const sources: string[] = [];
    walk(root, (path) => {
      if (path.endsWith('.css')) sheets.push(path);
      else if (/\.tsx?$/.test(path) && !/\.spec\.tsx?$/.test(path)) {
        sources.push(path);
      }
    });

    /*
     * Every reference to a stylesheet, by file name. Name rather than resolved
     * path: no two stylesheets in this app share a base name, and resolving
     * relative specifiers here would reimplement the bundler.
     *
     * THREE forms, and missing any one of them makes this test cry wolf:
     *   import './x.css'                — side effect, the common case
     *   import styles from './x.css'    — a CSS module
     *   @import './x.css'               — from inside another stylesheet,
     *                                     which is how `primitives.css` is
     *                                     reached and how this test first
     *                                     reported a false positive
     */
    const imported = new Set<string>();
    for (const file of [...sources, ...sheets]) {
      const text = readFileSync(file, 'utf8');
      for (const m of text.matchAll(/['"]([^'"]+\.css)['"]/g)) {
        imported.add(m[1].split('/').pop() as string);
      }
    }

    const orphaned = sheets
      .filter((s) => !imported.has(s.split('/').pop() as string))
      .map((s) => relative(root, s));

    expect(
      orphaned,
      `these stylesheets are never imported, so none of their rules apply:\n  ${orphaned.join('\n  ')}`,
    ).toEqual([]);
  });

  /*
   * A class worn by BOTH a link and a button neutralises the button's chrome.
   *
   * This has now shipped twice, caught by eye both times. `.doc-card__cover` is
   * the one action slot on a library card — an `<a>` for a cover letter, a
   * `<button>` for "Tailor to job", which must ask for the posting before there
   * is anywhere to go. `.doc-menu__item` is a row in that card's menu — anchors
   * for "Open" and "Edit design", buttons for "Rename" and "Delete".
   *
   * Both times the rule was written for the anchor and set only `color`, so the
   * button arrived as the browser draws one: grey `ButtonFace` behind muted
   * text, a border no sibling had, and Arial — a button resets the whole `font`
   * shorthand rather than inheriting it. The second time the reset DID exist,
   * on `--danger`, the modifier for the only button that was there at the time;
   * the next button added wore the base class and got nothing.
   *
   * Types cannot see CSS and jsdom applies no UA stylesheet, so the declaration
   * is the only place this is checkable without a real browser.
   */
  it.each(['.doc-card__cover', '.doc-menu__item'])(
    '%s neutralises the UA button chrome it shares with a link',
    (selector) => {
      const css = readFileSync(join(root, 'shell/shell.css'), 'utf8');
      const start = css.indexOf(`${selector} {`);
      const rule = css.slice(start, css.indexOf('}', start));

      for (const decl of [
        'appearance: none',
        'background: none',
        'border: 0',
        'font-family: inherit',
      ]) {
        expect(
          rule,
          `${selector} is worn by a <button>, so it must declare "${decl}"`,
        ).toContain(decl);
      }
    },
  );
});

/**
 * The résumé's typefaces are declared before anything draws a résumé.
 *
 * The defect this locks out: `@font-face` for the document faces was reached
 * only through `document.css`, which only the two code-split surfaces that draw
 * a résumé import. So the declarations resolved into the lazily-loaded editing
 * chunk, and on first paint of the preview the browser had no rule for
 * `TeX Gyre Heros` at all — it drew the fallback, whose metrics differ, and the
 * paginator measured a document whose line breaking was about to change. The
 * exported file and the screen then disagreed by a block.
 *
 * A declaration is not a download: no woff2 is fetched until a document asks
 * for one, so this costs the entry ~5KB of CSS text and removes the window in
 * which the wrong face is the only one available.
 *
 * Checked here rather than in the lib, because it is a property of how THIS app
 * splits its bundles — the lib is imported the same way either side of the bug.
 */
describe('the document faces are eager', () => {
  it('declares them from the entry stylesheet, not only from document.css', () => {
    const entry = readFileSync(join(root, 'styles.css'), 'utf8');
    expect(entry).toMatch(/@import\s+'@cvgs\/resume-templates\/fonts\.css'/);
  });
});
