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
});
