/**
 * Finishes the deployable Cloud Functions artifact after `nx run api:prune`.
 *
 * Three things the Nx prune step does not do, all of which the Firebase CLI
 * requires:
 *
 * 1. **`main`** — the pruned `dist/package.json` inherits no `main` field, so
 *    the CLI falls back to `index.js` and fails with "index.js does not exist".
 *    The esbuild target emits `main.js`.
 * 2. **`.env`** — non-secret runtime config (CORS origin, model tiers) has to
 *    live inside the functions source directory for Functions v2 to read it, but
 *    that directory is regenerated on every build, so it is copied in here
 *    rather than committed.
 * 3. **`node_modules`** — the CLI loads the artifact locally to discover exported
 *    functions, so `firebase-functions` must resolve from `dist` or it fails with
 *    "Failed to find location of Firebase Functions SDK". A manifest alone is not
 *    enough. This has to run here rather than as a one-off, because `nx build`
 *    wipes `dist` and takes `node_modules` with it.
 *
 * Secrets do NOT travel this path — they come from Secret Manager, bound via
 * `secrets:` in `main.ts`.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const dist = path.join(import.meta.dirname, '..', 'dist');
const ENTRY = 'main.js';

const pkgPath = path.join(dist, 'package.json');
if (!fs.existsSync(pkgPath)) {
  console.error(
    `[package] ${pkgPath} is missing — run \`nx run api:prune\` first.`,
  );
  process.exit(1);
}
if (!fs.existsSync(path.join(dist, ENTRY))) {
  console.error(`[package] ${ENTRY} is missing from the artifact.`);
  process.exit(1);
}

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.main = ENTRY;
fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);
console.log(`[package] package.json main -> ${ENTRY}`);

const envSrc = path.join(import.meta.dirname, '..', '.env.deploy');
if (fs.existsSync(envSrc)) {
  fs.copyFileSync(envSrc, path.join(dist, '.env'));
  console.log('[package] .env.deploy -> dist/.env');
} else {
  console.warn(
    '[package] no apps/api/.env.deploy — deploying with code defaults. ' +
      'CVGS_CORS_ORIGIN must be set for a deployed API (see .env.deploy.example).',
  );
}

// npm, not pnpm — and this is load-bearing on the server, not just locally.
// Cloud Build picks its package manager from the lockfile it finds. With
// `pnpm-lock.yaml` present it uses pnpm 10, which refuses to run dependency
// build scripts and fails the build outright:
//
//   [ERR_PNPM_IGNORED_BUILDS] Ignored build scripts: @firebase/util, protobufjs
//   Run "pnpm approve-builds" to pick which dependencies should be allowed…
//
// Installing with npm here produces `package-lock.json`; dropping the pnpm
// lockfile afterwards leaves exactly one, so the server build is npm-based and
// pinned, matching what was resolved locally.
//
// NOTE this install resolves FRESH — the pruned manifest's ranges are all npm
// has here, and the workspace's pnpm resolution does not carry over. So a
// caret range in `apps/api/package.json` is resolved against the registry AT
// DEPLOY TIME, not against the lockfile, and a package published since the last
// deploy can enter the artifact having never been built or tested.
//
// That is what broke a deploy: `@sentry/hono` was `^10.68.0` while
// `@sentry/node` was pinned to `10.68.0`. npm took hono 10.69.0, whose
// `peerOptional @sentry/node` is the exact `10.69.0`, and ERESOLVE killed the
// predeploy. The two packages are versioned in lockstep upstream, so any caret
// on one half of such a pair drifts the moment upstream publishes.
//
// Both are therefore pinned exactly. Bump them together, never one alone.
console.log('[package] installing production dependencies into dist/…');
execFileSync('npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], {
  cwd: dist,
  stdio: ['ignore', 'ignore', 'inherit'],
});

const pnpmLock = path.join(dist, 'pnpm-lock.yaml');
if (fs.existsSync(pnpmLock)) {
  fs.rmSync(pnpmLock);
  console.log('[package] removed pnpm-lock.yaml (Cloud Build must use npm)');
}
if (!fs.existsSync(path.join(dist, 'package-lock.json'))) {
  console.error('[package] npm install produced no package-lock.json');
  process.exit(1);
}
console.log('[package] artifact ready');
