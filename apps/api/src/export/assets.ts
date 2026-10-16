import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { ExportAssets } from './document.js';

/**
 * The document bundle, read from the deployed artifact.
 *
 * Shipped prebuilt in `@resumekit/react` (`dist/export-bundle`) and copied in by
 * the API's build, so the running function carries the same components the
 * editor draws with — the same package version, pinned once in the workspace
 * catalog. It is an OPAQUE asset here: this app never imports a template, a React
 * component or a stylesheet (lint bans `@resumekit/react` in `scope:api`), so it
 * carries no UI framework it has no other use for.
 *
 * Read once and held. The files are ~1.4MB together and every export needs both,
 * so re-reading per request would be filesystem work repeated for no reason;
 * holding them costs an instance a fixed 1.4MB and saves it on every render.
 *
 * In DEVELOPMENT the hold is keyed to the file's mtime — see {@link stampOf}.
 */
let cached: ExportAssets | undefined;
/** The mtimes the cached copy was read from, in development only. */
let cachedStamp: string | undefined;

/**
 * Whether a long-lived process may hold the bundle forever.
 *
 * In production it may, and should: a deployed function's bundle cannot change
 * under it, because a new bundle means a new deploy means a new process.
 *
 * A DEV SERVER is the opposite — it outlives many bundle builds — and holding
 * the first one it read is a trap with a long fuse. `rendererVersion` is the
 * hash of `js + css` precisely so a template edit invalidates the export cache;
 * hashing a copy read hours ago means the edit lands on disk, the hash does not
 * move, the cache hits, and the export comes back BYTE-IDENTICAL. It looks like
 * the change did nothing. It cost two rounds of "still the same" to find, on a
 * one-character colour change that was correct the whole time.
 */
function holdForever(): boolean {
  return process.env['NODE_ENV'] === 'production';
}

/** The bundle's identity on disk: its size and mtime, cheap to re-check. */
function stampOf(root: string): string | undefined {
  try {
    return ['bundle.js', 'bundle.css']
      .map((f) => {
        const s = statSync(join(root, f));
        return `${s.size}:${s.mtimeMs}`;
      })
      .join('|');
  } catch {
    return undefined;
  }
}

/**
 * Where the bundle actually is, found rather than assumed.
 *
 * The build emits sources and assets into DIFFERENT trees: this module compiles
 * to `<dist>/apps/api/src/export/` (esbuild runs with `bundle: false`, so the
 * directory structure is preserved) while the assets are copied to
 * `<dist>/assets/export/`. A path relative to `__dirname` therefore needs four
 * `..` segments — and would break silently the next time the build layout moves,
 * as "export unavailable" in production and nothing else.
 *
 * So it walks up looking for the directory instead. Bounded, because an
 * unbounded walk on a missing bundle would climb to the filesystem root and
 * could find some unrelated `assets/export` on the way.
 *
 * `CVGS_EXPORT_ASSETS` overrides it: a test points at a fixture, and local
 * development points straight at the library's build output so a template edit
 * needs no repackaging.
 */
function assetRoot(): string | undefined {
  const override = process.env['CVGS_EXPORT_ASSETS'];
  if (override) return override;

  let dir = __dirname;
  for (let up = 0; up < 6; up++) {
    const candidate = join(dir, 'assets/export');
    if (existsSync(join(candidate, 'bundle.js'))) return candidate;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return undefined;
}

/**
 * The bundle, or undefined when it was not packaged.
 *
 * Undefined rather than a throw: the composition root turns a missing bundle
 * into "export is not configured", so an API built without it still serves every
 * other route. A throw here would be a module-load failure during deploy-time
 * function discovery, which takes down the whole deploy.
 */
export function loadExportAssets(): ExportAssets | undefined {
  if (cached && holdForever()) return cached;
  const root = assetRoot();
  if (!root) {
    console.error(
      '[export] document bundle not found near ' +
        `${__dirname}. Export will report itself unavailable. Build the API ` +
        '(`nx build api`), or point CVGS_EXPORT_ASSETS at ' +
        '`@resumekit/react/dist/export-bundle`.',
    );
    return undefined;
  }
  /* Outside production, a `stat` per call decides whether the held copy is
     still the one on disk. Two `stat`s are nothing beside a render. */
  const stamp = stampOf(root);
  if (cached && stamp !== undefined && stamp === cachedStamp) return cached;

  try {
    cached = {
      js: readFileSync(join(root, 'bundle.js'), 'utf8'),
      css: readFileSync(join(root, 'bundle.css'), 'utf8'),
    };
    cachedStamp = stamp;
    return cached;
  } catch (error) {
    console.error(
      `[export] document bundle at ${root} could not be read:`,
      error instanceof Error ? error.message : 'unknown error',
    );
    return undefined;
  }
}
