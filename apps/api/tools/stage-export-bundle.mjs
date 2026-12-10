/**
 * Copies the PDF document bundle out of `@resumekit/react` into
 * `apps/api/.export-bundle/`, where the build's asset step picks it up.
 *
 * The build cannot copy it straight from the package: asset globbing skips
 * `node_modules`, and the deployed artifact installs runtime dependencies only,
 * which this is not. Resolved, not assumed, so a `pnpm dev:link`ed checkout
 * supplies its own build.
 */
import { cpSync, existsSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

/* `@resumekit/export` ships the bundle as its whole `dist` (resumekit 0.8). */
const pkg = createRequire(import.meta.url).resolve(
  '@resumekit/export/package.json',
);
const from = join(dirname(pkg), 'dist');
const to = join(import.meta.dirname, '..', '.export-bundle');

if (!existsSync(join(from, 'bundle.js'))) {
  console.error(`[export] no document bundle in ${from}`);
  process.exit(1);
}
rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
