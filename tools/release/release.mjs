#!/usr/bin/env node
/**
 * Releases and rollback (`release-versioning`, #120). Runbook: apps/api/README.md
 * → "Releases and rollback".
 *
 *   next-version                       print the next vYYYY.MM.DD.N from git tags
 *   snapshot  --env --release --commit --deployed app,marketing [--render-digest] [--run-url] [--out]
 *   rollback  --env --to <release|previous> [--surfaces all|app|marketing] [--reason] [--actor] [--dry-run]
 *   freeze-check --env                 fail while deploys are frozen
 *   unfreeze  --env [--actor]          lift the freeze
 *   route-latest --env                 send every API service to its newest revision
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { gcp } from './gcp.mjs';
import {
  buildManifest,
  describeStep,
  followsLatest,
  isVersion,
  liveAfterRollback,
  nextVersion,
  previousRelease,
  rollbackPlan,
  servingRevision,
} from './lib.mjs';

const SERVICES = ['api', 'apiwork', 'accountdeletionsweep', 'guestexpirysweep'];

const ENVIRONMENTS = {
  prod: {
    environment: 'production',
    project: 'resume-graph-stack',
    region: 'us-central1',
    bucket: 'resume-graph-stack-releases',
    hosting: { app: 'resume-graph-app', marketing: 'resume-graph-stack' },
    services: SERVICES,
    rules: {
      firestore: 'cloud.firestore',
      storage: 'firebase.storage/resume-graph-stack.firebasestorage.app',
    },
    health: 'https://api-vj3vuqcllq-uc.a.run.app/health',
    // Keeps the live function image and the five before it, so the last five
    // releases restore in place; Firebase's own rule deletes the rest after a
    // day. Production only. See apps/api/README.md → "Releases and rollback".
    keepImagesPolicy: 'keep-last-6-function-images',
  },
  staging: {
    environment: 'staging',
    project: 'resume-graph-stack-staging',
    region: 'us-central1',
    bucket: 'resume-graph-stack-staging-releases',
    hosting: { app: 'resume-graph-stack-staging' },
    services: SERVICES,
    rules: { firestore: 'cloud.firestore' },
    health: 'https://api-7yeus72tqa-uc.a.run.app/health',
  },
};

const CURRENT = 'current.json';
const FREEZE = 'freeze.json';

const { positionals, values: args } = parseArgs({
  allowPositionals: true,
  options: {
    env: { type: 'string' },
    release: { type: 'string' },
    commit: { type: 'string' },
    deployed: { type: 'string', default: '' },
    'render-digest': { type: 'string' },
    'run-url': { type: 'string' },
    out: { type: 'string' },
    to: { type: 'string' },
    surfaces: { type: 'string', default: 'all' },
    reason: { type: 'string', default: '' },
    actor: {
      type: 'string',
      default: process.env['GITHUB_ACTOR'] ?? 'unknown',
    },
    'dry-run': { type: 'boolean', default: false },
  },
});

function warn(message) {
  console.error(
    process.env['GITHUB_ACTIONS']
      ? `::warning::${message}`
      : `warning: ${message}`,
  );
}

function fail(message) {
  console.error(
    process.env['GITHUB_ACTIONS'] ? `::error::${message}` : message,
  );
  process.exit(1);
}

function environment() {
  const env = ENVIRONMENTS[args.env ?? ''];
  if (!env)
    fail(`--env must be one of: ${Object.keys(ENVIRONMENTS).join(', ')}`);
  return { ...env, api: gcp(env.project, env.region) };
}

async function readLive(env) {
  const live = { hosting: {}, run: {}, rules: {} };
  for (const [key, site] of Object.entries(env.hosting)) {
    live.hosting[key] = await env.api.liveHosting(site);
  }
  for (const name of env.services) {
    live.run[name] = {
      revision: servingRevision(await env.api.runService(name)),
    };
  }
  for (const [key, name] of Object.entries(env.rules)) {
    live.rules[key] = await env.api.liveRules(name);
  }
  return live;
}

const commands = {
  'next-version'() {
    const tags = execFileSync('git', ['tag', '--list', 'v*'], {
      encoding: 'utf8',
    });
    console.log(nextVersion(tags.split('\n').filter(Boolean)));
  },

  async snapshot() {
    const env = environment();
    if (!isVersion(args.release ?? '')) fail('--release must be vYYYY.MM.DD.N');
    if (!args.commit) fail('--commit is required');
    const live = await readLive(env);
    live.render = { image_digest: args['render-digest'] ?? null };
    const previous = await env.api.readJson(env.bucket, CURRENT);
    const manifest = buildManifest({
      release: args.release,
      commit: args.commit,
      environment: env.environment,
      project: env.project,
      createdAt: new Date().toISOString(),
      runUrl: args['run-url'],
      live,
      previous,
      deployed: args.deployed.split(',').filter(Boolean),
    });
    await env.api.writeJson(
      env.bucket,
      `manifests/${args.release}.json`,
      manifest,
    );
    await env.api.writeJson(env.bucket, CURRENT, manifest);
    if (env.keepImagesPolicy) {
      const ids = await env.api.cleanupPolicyIds('gcf-artifacts');
      if (!ids.includes(env.keepImagesPolicy)) {
        warn(
          `gcf-artifacts has lost the ${env.keepImagesPolicy} cleanup policy: ` +
            'function images will be deleted after a day, and releases older than ' +
            'that will only be restorable by rebuilding. Restore it (apps/api/README.md).',
        );
      }
    }
    const text = `${JSON.stringify(manifest, null, 2)}\n`;
    if (args.out) writeFileSync(args.out, text);
    console.log(text);
  },

  async rollback() {
    const env = environment();
    let to = args.to ?? '';
    if (to !== 'previous' && !isVersion(to)) {
      fail('--to must be a release (vYYYY.MM.DD.N) or "previous"');
    }
    if (!['all', 'app', 'marketing'].includes(args.surfaces)) {
      fail('--surfaces must be all, app or marketing');
    }
    const current = await env.api.readJson(env.bucket, CURRENT);
    if (to === 'previous') {
      const recorded = (await env.api.listNames(env.bucket, 'manifests/')).map(
        (n) => n.replace(/^manifests\//, '').replace(/\.json$/, ''),
      );
      to = previousRelease(recorded, current?.release) ?? '';
      if (!to)
        fail(
          `No release before ${current?.release ?? 'the live one'} is recorded.`,
        );
    }
    const target = await env.api.readJson(env.bucket, `manifests/${to}.json`);
    if (!target) fail(`No manifest for ${to} in gs://${env.bucket}/manifests/`);
    const steps = rollbackPlan(target, current, args.surfaces);

    console.log(
      `Rollback ${env.environment}: ${current?.release ?? '(no current release)'} → ${to} (${args.surfaces})`,
    );
    steps.forEach((s, i) => console.log(`  ${i + 1}. ${describeStep(s)}`));

    const missing = [];
    for (const s of steps.filter((s) => !s.noop)) {
      const exists =
        s.kind === 'hosting'
          ? await env.api.hostingVersionReady(s.version)
          : s.kind === 'run'
            ? await env.api.revisionRestorable(s.service, s.revision)
            : await env.api.rulesetExists(s.ruleset);
      if (!exists) missing.push(describeStep(s));
    }
    if (missing.length) {
      fail(
        `Cannot restore ${to} in place; missing: ${missing.join('; ')}. ` +
          `Rebuild it instead: dispatch CI with ref=${to}.`,
      );
    }
    if (args['dry-run']) {
      console.log('Dry run: preflight passed, nothing changed.');
      return;
    }

    const at = new Date().toISOString();
    // Frozen BEFORE anything moves, so a deploy cannot race the rollback.
    await env.api.writeJson(env.bucket, FREEZE, {
      release: to,
      reason: args.reason,
      actor: args.actor,
      at,
    });

    for (const s of steps.filter((s) => !s.noop)) {
      console.log(`→ ${describeStep(s)}`);
      if (s.kind === 'hosting') {
        await env.api.releaseHosting(s.site, s.version, `rollback to ${to}`);
      } else if (s.kind === 'run') {
        env.api.routeTraffic(s.service, s.revision);
      } else {
        await env.api.releaseRules(s.name, s.ruleset);
      }
    }

    const problems = await verify(env, steps, target);
    await env.api.writeJson(env.bucket, `events/${at}-rollback-${to}.json`, {
      type: 'rollback',
      from: current?.release ?? null,
      to,
      surfaces: args.surfaces,
      reason: args.reason,
      actor: args.actor,
      at,
      verified: problems.length === 0,
      problems,
    });
    await env.api.writeJson(
      env.bucket,
      CURRENT,
      liveAfterRollback(current, target, steps, args.surfaces, at),
    );
    if (problems.length)
      fail(`Rollback applied but not verified: ${problems.join('; ')}`);
    console.log(
      `Rolled back to ${to}. Deploys are frozen until CI is dispatched with lift_freeze.`,
    );
  },

  async 'freeze-check'() {
    const env = environment();
    const freeze = await env.api.readJson(env.bucket, FREEZE);
    if (freeze) {
      fail(
        `${env.environment} deploys are frozen since ${freeze.at}: rolled back to ` +
          `${freeze.release} by ${freeze.actor}${freeze.reason ? ` (${freeze.reason})` : ''}. ` +
          'Dispatch CI with lift_freeze once the fix is merged.',
      );
    }
    console.log(`${env.environment} deploys are not frozen.`);
  },

  async unfreeze() {
    const env = environment();
    const freeze = await env.api.readJson(env.bucket, FREEZE);
    if (!freeze) {
      console.log('Not frozen.');
      return;
    }
    await env.api.writeJson(
      env.bucket,
      `events/${new Date().toISOString()}-unfreeze.json`,
      {
        type: 'unfreeze',
        freeze,
        actor: args.actor,
      },
    );
    await env.api.remove(env.bucket, FREEZE);
    console.log(`Lifted the freeze on ${freeze.release} (${freeze.at}).`);
  },

  async 'route-latest'() {
    const env = environment();
    for (const name of env.services) {
      if (followsLatest(await env.api.runService(name))) continue;
      console.log(`→ Cloud Run ${name} → newest revision`);
      env.api.routeTraffic(name, 'LATEST');
    }
  },
};

/** Reads back what the rollback should have changed, and the API's own answer. */
async function verify(env, steps, target) {
  const problems = [];
  for (const s of steps) {
    if (s.kind === 'hosting') {
      const live = await env.api.liveHosting(s.site);
      if (live.version !== s.version)
        problems.push(`${s.site} serves ${live.version}`);
    } else if (s.kind === 'run') {
      const serving = servingRevision(await env.api.runService(s.service));
      if (serving !== s.revision)
        problems.push(`${s.service} serves ${serving}`);
    } else {
      const live = await env.api.liveRules(s.name);
      if (live.ruleset !== s.ruleset)
        problems.push(`${s.name} is ${live.ruleset}`);
    }
  }
  const expected = target.run?.api?.release;
  if (expected && steps.some((s) => s.kind === 'run')) {
    let reported;
    for (let attempt = 1; attempt <= 6; attempt++) {
      try {
        const res = await fetch(env.health, {
          signal: AbortSignal.timeout(20_000),
        });
        reported = (await res.json()).release;
        if (reported === expected) break;
      } catch {
        // A cold instance; try again.
      }
      await new Promise((r) => setTimeout(r, 5_000));
    }
    if (reported !== expected) {
      problems.push(
        `/health reports ${reported ?? 'no release'}, expected ${expected}`,
      );
    }
  }
  return problems;
}

const command = commands[positionals[0] ?? ''];
if (!command) fail(`Usage: release.mjs <${Object.keys(commands).join('|')}> …`);
await command();
