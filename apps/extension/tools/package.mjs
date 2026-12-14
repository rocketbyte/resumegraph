#!/usr/bin/env node
/**
 * Packages the built extension for the Chrome Web Store (#141), and refuses to
 * package one that would point real users at a developer's machine.
 *
 *   pnpm nx run extension:package
 *
 * Reads apps/extension/dist (built by `extension:build`) and writes
 * apps/extension/release/resume-graph-extension-<version>.zip. Fails when:
 *   - a required setting is missing (the API's two functions, Firebase);
 *   - the manifest trusts or calls a local address (localhost, 127.0.0.1);
 *   - the bundle still targets the Auth emulator or the demo project;
 *   - a required file is missing.
 *
 * It builds the extension itself, from ONE explicit env file — the root
 * `.env.production` by default, or `--env-file <path>` (CI writes one from the
 * repository variables). Inherited VITE_* values are dropped first: Nx loads the
 * root `.env` (the demo project and the Auth emulator) into every task's
 * environment, and Vite ranks the environment above any env file, so a build
 * that inherited it would quietly ship a development extension.
 */
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const fail = (message) => {
  console.error(`✗ ${message}`);
  process.exit(1);
};

const workspace = resolve(root, '../..');
/* `--env-file path` or `--env-file=path` (how Nx forwards it). */
const argEnv = process.argv
  .map((arg, i, all) =>
    arg.startsWith('--env-file=')
      ? arg.slice('--env-file='.length)
      : arg === '--env-file'
        ? all[i + 1]
        : undefined,
  )
  .find(Boolean);
const envFile = resolve(workspace, argEnv ?? '.env.production');
if (!existsSync(envFile)) fail(`no env file at ${envFile}.`);
const fromFile = Object.fromEntries(
  readFileSync(envFile, 'utf8')
    .split('\n')
    .map((line) => /^\s*(VITE_[A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line))
    .filter(Boolean)
    .map(([, key, value]) => [key, value.replace(/^(['"])(.*)\1$/, '$2')]),
);
const productionEnv = {
  VITE_EXTENSION_APP_URL: 'https://app.resumegraph.io',
  ...fromFile,
  /* Never the emulator in a store build, whatever the file says. */
  VITE_FIREBASE_AUTH_EMULATOR_URL: '',
};
for (const key of [
  'VITE_API_BASE_URL',
  /* Without it, background tailoring hits the quick function's 60 s limit. */
  'VITE_API_WORK_URL',
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
]) {
  if (!productionEnv[key]) fail(`${key} is not set in ${envFile}.`);
}
const inherited = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !key.startsWith('VITE_')),
);
execFileSync(
  'pnpm',
  [
    'exec',
    'vite',
    'build',
    '--config',
    join(root, 'vite.config.mts'),
    '--logLevel',
    'warn',
  ],
  { cwd: workspace, stdio: 'inherit', env: { ...inherited, ...productionEnv } },
);

if (!existsSync(join(dist, 'manifest.json'))) {
  fail(
    'apps/extension/dist has no manifest.json — run `pnpm nx build extension` first.',
  );
}
const manifest = JSON.parse(readFileSync(join(dist, 'manifest.json'), 'utf8'));
const { version } = JSON.parse(
  readFileSync(join(root, 'package.json'), 'utf8'),
);
if (manifest.version !== version) {
  fail(
    `dist is version ${manifest.version}, package.json says ${version} — rebuild.`,
  );
}

const LOCAL = /localhost|127\.0\.0\.1|0\.0\.0\.0/;
const trusted = [
  ...(manifest.host_permissions ?? []),
  ...(manifest.externally_connectable?.matches ?? []),
];
for (const origin of trusted) {
  if (LOCAL.test(origin)) {
    fail(
      `the manifest points at ${origin}. Build with the production ` +
        'VITE_API_BASE_URL and VITE_EXTENSION_APP_URL.',
    );
  }
  if (!origin.startsWith('https://')) fail(`${origin} is not https.`);
}

const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? files(join(dir, entry.name))
      : [join(dir, entry.name)],
  );
const bundle = files(dist)
  .filter((f) => f.endsWith('.js'))
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n');
if (/127\.0\.0\.1:9099|localhost:9099/.test(bundle)) {
  fail(
    'the bundle connects to the Auth emulator. Build with VITE_FIREBASE_AUTH_EMULATOR_URL= (empty).',
  );
}
if (/demo-cvgs|demo-api-key/.test(bundle)) {
  fail(
    'the bundle uses the demo Firebase project. Build with the production VITE_FIREBASE_* values.',
  );
}
for (const required of [
  'background.js',
  'popup.html',
  'icons/128.png',
  '_locales/en/messages.json',
]) {
  if (!existsSync(join(dist, required))) fail(`dist is missing ${required}.`);
}

const out = join(root, 'release');
mkdirSync(out, { recursive: true });
const zip = join(out, `resume-graph-extension-${version}.zip`);
rmSync(zip, { force: true });
/* -X: no extra file attributes, so the same build zips to the same bytes. */
execFileSync('zip', ['-rqX', zip, '.'], { cwd: dist, stdio: 'inherit' });

console.log(`✓ ${zip}`);
console.log(`  version ${version}`);
console.log(`  trusts ${trusted.join(', ')}`);
