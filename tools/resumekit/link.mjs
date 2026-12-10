#!/usr/bin/env node
/**
 * Points the workspace at a local resumekit checkout, or back at the registry.
 *
 *   pnpm dev:link     # ../resumekit, or RESUMEKIT_DIR
 *   pnpm dev:unlink
 *   node tools/resumekit/link.mjs --check    # fails if a link is present (CI)
 *   node tools/resumekit/link.mjs --staged   # the same, for what is staged (pre-commit)
 *
 * A link is two `link:` overrides in pnpm-workspace.yaml, so every project that
 * depends on `@resumekit/*` gets the checkout, not just the root. Together with
 * the `@resumekit/source` condition (tsconfig.base.json, apps/web's Vite config)
 * an edit in the checkout reaches the dev server with no build and no reinstall.
 * The overrides change pnpm-workspace.yaml and the lockfile, so a link must never
 * be committed: the pre-commit hook (.githooks/pre-commit) runs `--staged`, and
 * CI runs `--check`. `--staged` reads the index, not the working tree, so other
 * work can still be committed while linked.
 *
 * ONE COPY OF EACH SHARED PACKAGE. A linked package resolves its imports from
 * its own real path, so it would find the checkout's `zod` and `react`, not this
 * workspace's. Two Reacts break every hook, and TypeScript comparing two copies
 * of zod's types runs out of memory. So linking also points the checkout's
 * copies of the shared packages at this workspace's — its packages' own, and
 * the peer links its dependencies resolve React through — and unlinking puts
 * the checkout's own back (recorded in its node_modules). A `pnpm install` in the
 * checkout undoes the sharing: run `pnpm dev:link` again after one.
 */
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '../..');
const WORKSPACE = join(ROOT, 'pnpm-workspace.yaml');
const MARK = '  # pnpm dev:link — local only, never commit';
const PACKAGES = ['schema', 'react', 'static', 'export'];
/** Per package, what must be the same copy on both sides of the link. */
const SHARED = {
  schema: ['zod'],
  react: ['zod', 'react', 'react-dom', '@types/react', '@types/react-dom'],
  static: ['zod'],
  export: [],
};
/**
 * What the checkout's own dependencies take as peers: `@dnd-kit` needs the
 * React the editor renders with, and finds it through a link in the checkout's
 * store, past the copies above.
 */
const PEERS = ['react', 'react-dom'];
/** Where this workspace's copies are found, in order. */
const OURS = [
  'apps/web/node_modules',
  'libs/core/node_modules',
  'node_modules',
];

const linked = (text) => text.includes(MARK);

/** The marker and the link lines under it, however many packages there are. */
function unlinkText(text) {
  const kept = [];
  let inLink = false;
  for (const line of text.split('\n')) {
    if (line === MARK) {
      inLink = true;
      continue;
    }
    if (inLink && /^  '@resumekit\/[a-z-]+': link:/.test(line)) continue;
    inLink = false;
    kept.push(line);
  }
  return kept.join('\n');
}

/** The checkout a linked workspace points at, read back from its override. */
function linkedDir(text) {
  const line = text
    .split('\n')
    .find((l) => l.includes("'@resumekit/schema': link:"));
  return line
    ? resolve(ROOT, line.split('link:')[1].trim(), '../..')
    : undefined;
}

function install() {
  execFileSync('pnpm', ['install', '--no-frozen-lockfile'], {
    cwd: ROOT,
    stdio: 'inherit',
  });
}

function ourCopy(name) {
  for (const base of OURS) {
    const path = join(ROOT, base, name);
    if (existsSync(path)) return realpathSync(path);
  }
  throw new Error(`This workspace has no ${name} to share.`);
}

function present(path) {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
}

function recordOf(dir) {
  return join(dir, 'node_modules', '.resumegraph-link.json');
}

/**
 * Every peer link in the checkout's store (`.pnpm/<dep>/node_modules/react`).
 * Only links: the store's own copy of React is a directory, and stays.
 */
function peerLinks(dir) {
  const store = join(dir, 'node_modules', '.pnpm');
  if (!existsSync(store)) return [];
  return readdirSync(store).flatMap((entry) =>
    PEERS.map((name) => ({
      name,
      at: join(store, entry, 'node_modules', name),
    })).filter(({ at }) => present(at) && lstatSync(at).isSymbolicLink()),
  );
}

function shareCopies(dir) {
  const record = recordOf(dir);
  const original = existsSync(record)
    ? JSON.parse(readFileSync(record, 'utf8'))
    : {};
  const share = (name, at) => {
    if (!(at in original)) original[at] = present(at) ? readlinkSync(at) : null;
    rmSync(at, { force: true });
    mkdirSync(dirname(at), { recursive: true });
    symlinkSync(ourCopy(name), at);
  };
  for (const pkg of PACKAGES) {
    for (const name of SHARED[pkg]) {
      share(name, join(dir, 'packages', pkg, 'node_modules', name));
    }
  }
  for (const { name, at } of peerLinks(dir)) share(name, at);
  writeFileSync(record, JSON.stringify(original, null, 2));
}

function restoreCopies(dir) {
  const record = recordOf(dir);
  if (!existsSync(record)) return;
  const original = JSON.parse(readFileSync(record, 'utf8'));
  for (const [at, target] of Object.entries(original)) {
    rmSync(at, { force: true });
    if (target) symlinkSync(target, at);
    else if (readdirSync(dirname(at)).length === 0)
      rmSync(dirname(at), { recursive: true });
  }
  rmSync(record);
}

const [command = 'link'] = process.argv.slice(2);
const text = readFileSync(WORKSPACE, 'utf8');

/** A file as it is staged for the next commit; empty when it is not tracked. */
function staged(file) {
  try {
    return execFileSync('git', ['show', `:${file}`], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return '';
  }
}

if (command === '--check' || command === '--staged') {
  const read =
    command === '--staged'
      ? staged
      : (file) => readFileSync(join(ROOT, file), 'utf8');
  if (
    linked(read('pnpm-workspace.yaml')) ||
    /link:[^\n]*resumekit/.test(read('pnpm-lock.yaml'))
  ) {
    console.error(
      command === '--staged'
        ? 'This commit would link resumekit to a local checkout. Unstage pnpm-workspace.yaml and pnpm-lock.yaml, or run `pnpm dev:unlink` first.'
        : 'resumekit is linked to a local checkout. Run `pnpm dev:unlink` before committing.',
    );
    process.exit(1);
  }
  process.exit(0);
}

if (command === 'unlink') {
  if (!linked(text)) {
    console.log('resumekit is not linked.');
    process.exit(0);
  }
  const dir = linkedDir(text);
  writeFileSync(WORKSPACE, unlinkText(text));
  install();
  if (dir) restoreCopies(dir);
  console.log('resumekit now comes from the registry.');
  process.exit(0);
}

const dir = resolve(ROOT, process.env.RESUMEKIT_DIR ?? '../resumekit');
for (const name of PACKAGES) {
  if (!existsSync(join(dir, 'packages', name, 'package.json'))) {
    console.error(`No resumekit checkout at ${dir} (set RESUMEKIT_DIR).`);
    process.exit(1);
  }
}
const lines = PACKAGES.map(
  (name) =>
    `  '@resumekit/${name}': link:${relative(ROOT, join(dir, 'packages', name))}`,
);
const base = linked(text) ? unlinkText(text) : text;
if (!/^overrides:$/m.test(base)) {
  console.error(
    'pnpm-workspace.yaml has no `overrides:` block to add the link to.',
  );
  process.exit(1);
}
writeFileSync(
  WORKSPACE,
  base.replace(/^overrides:$/m, ['overrides:', MARK, ...lines].join('\n')),
);
install();
shareCopies(dir);
console.log(
  `resumekit linked from ${dir}. Edits there reach \`nx serve web\` live; ` +
    'rebuild it (`pnpm build`) only for /static or the PDF export bundle. ' +
    '`pnpm dev:unlink` before committing.',
);
