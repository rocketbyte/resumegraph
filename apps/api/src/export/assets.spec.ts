import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * The bundle is held in a module-level variable, so every case here needs a
 * fresh module registry — otherwise the second test reads the first one's copy.
 */
async function freshLoad() {
  vi.resetModules();
  const mod = await import('./assets.js');
  return mod.loadExportAssets;
}

let root: string;
const NODE_ENV = process.env['NODE_ENV'];

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'cvgs-assets-'));
  process.env['CVGS_EXPORT_ASSETS'] = root;
  writeFileSync(join(root, 'bundle.js'), 'JS_V1');
  writeFileSync(join(root, 'bundle.css'), '--h-ink:#111');
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
  delete process.env['CVGS_EXPORT_ASSETS'];
  if (NODE_ENV === undefined) delete process.env['NODE_ENV'];
  else process.env['NODE_ENV'] = NODE_ENV;
});

/** Rewrites the bundle and guarantees a different mtime than the first write. */
function rewrite(css: string) {
  const later = Date.now() + 5_000;
  writeFileSync(join(root, 'bundle.css'), css);
  const { utimesSync } = require('node:fs') as typeof import('node:fs');
  utimesSync(join(root, 'bundle.css'), later / 1000, later / 1000);
}

describe('the export bundle a long-lived process holds', () => {
  it('picks up a rebuilt bundle outside production', async () => {
    /*
     * The trap this closes, which cost two rounds of "still the same" on a
     * one-character colour change that was correct the whole time:
     *
     * `rendererVersion` is the hash of `js + css`, precisely so a template edit
     * invalidates the export cache. Hashing a copy read hours earlier means the
     * edit lands on disk, the hash does not move, the cache hits, and the export
     * comes back BYTE-IDENTICAL — indistinguishable from the change doing
     * nothing. A dev server outlives many bundle builds; a deployed function
     * outlives none.
     */
    process.env['NODE_ENV'] = 'development';
    const load = await freshLoad();
    expect(load()?.css).toBe('--h-ink:#111');

    rewrite('--h-ink:#000');
    expect(load()?.css).toBe('--h-ink:#000');
  });

  it('holds the first copy in production', async () => {
    /*
     * Correct there, and deliberately: a deployed function's bundle cannot
     * change under it, because a new bundle means a new deploy means a new
     * process. Re-reading would be filesystem work per render for a file that
     * cannot have moved.
     */
    process.env['NODE_ENV'] = 'production';
    const load = await freshLoad();
    expect(load()?.css).toBe('--h-ink:#111');

    rewrite('--h-ink:#000');
    expect(load()?.css).toBe('--h-ink:#111');
  });

  it('serves the held copy when nothing changed', async () => {
    // The re-check is a `stat`, not a re-read: an unchanged bundle keeps
    // returning the same object rather than being parsed off disk per render.
    process.env['NODE_ENV'] = 'development';
    const load = await freshLoad();
    expect(load()).toBe(load());
  });

  it('reports a missing bundle rather than throwing', async () => {
    // The composition root turns undefined into "export is not configured", so
    // an API built without the bundle still serves every other route.
    process.env['CVGS_EXPORT_ASSETS'] = join(root, 'nowhere');
    const load = await freshLoad();
    expect(load()).toBeUndefined();
  });
});
