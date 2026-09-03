import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { ExportAssets } from './document.js';

/**
 * The document bundle, read from the deployed artifact.
 *
 * Built by `resume-templates:build-export` and copied in by the API's build, so
 * the running function carries the same components the editor draws with. It is
 * an OPAQUE asset here: this app never imports a template, a React component or
 * a stylesheet, which is what keeps `apps/api` free of `scope:templates` and of
 * a UI framework it has no other use for.
 *
 * Read once and held. The files are ~1.4MB together and every export needs both,
 * so re-reading per request would be filesystem work repeated for no reason;
 * holding them costs an instance a fixed 1.4MB and saves it on every render.
 */
let cached: ExportAssets | undefined;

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
  if (cached) return cached;
  const root = assetRoot();
  if (!root) {
    console.error(
      '[export] document bundle not found near ' +
        `${__dirname}. Export will report itself unavailable. Build it with ` +
        '`nx run resume-templates:build-export`.',
    );
    return undefined;
  }
  try {
    cached = {
      js: readFileSync(join(root, 'bundle.js'), 'utf8'),
      css: readFileSync(join(root, 'bundle.css'), 'utf8'),
    };
    return cached;
  } catch (error) {
    console.error(
      `[export] document bundle at ${root} could not be read:`,
      error instanceof Error ? error.message : 'unknown error',
    );
    return undefined;
  }
}
