import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildManifest,
  followsLatest,
  liveAfterRollback,
  nextVersion,
  previousRelease,
  rollbackPlan,
  servingRevision,
} from './lib.mjs';

const OCT_13 = new Date('2026-10-13T23:59:00Z');

test('the first release of a day is .1, whatever earlier days reached', () => {
  assert.equal(
    nextVersion(['v2026.10.12.7', 'sdk-v1.2.0'], OCT_13),
    'v2026.10.13.1',
  );
});

test('later releases count past the highest of the day, not the number of tags', () => {
  assert.equal(
    nextVersion(['v2026.10.13.1', 'v2026.10.13.3', 'v2026.10.13.x'], OCT_13),
    'v2026.10.13.4',
  );
});

test('the day is UTC', () => {
  assert.equal(
    nextVersion([], new Date('2026-10-13T23:30:00-05:00')),
    'v2026.10.14.1',
  );
});

test('previous is the highest release below the live one, by number not by text', () => {
  const recorded = [
    'v2026.10.13.1',
    'v2026.10.13.2',
    'v2026.10.13.10',
    'v2026.10.12.4',
  ];
  assert.equal(previousRelease(recorded, 'v2026.10.13.10'), 'v2026.10.13.2');
  // After rolling back to .2, previous goes one further.
  assert.equal(previousRelease(recorded, 'v2026.10.13.2'), 'v2026.10.13.1');
  assert.equal(previousRelease(recorded, 'v2026.10.12.4'), null);
});

test('the serving revision is the one holding all traffic, and a split is refused', () => {
  const pinned = {
    name: 'api',
    trafficStatuses: [
      {
        type: 'TRAFFIC_TARGET_ALLOCATION_TYPE_LATEST',
        revision: 'api-2',
        percent: 100,
      },
    ],
  };
  assert.equal(servingRevision(pinned), 'api-2');
  assert.throws(() =>
    servingRevision({
      name: 'api',
      trafficStatuses: [
        { revision: 'api-1', percent: 50 },
        { revision: 'api-2', percent: 50 },
      ],
    }),
  );
});

test('a service follows latest only when all traffic is the LATEST target', () => {
  assert.equal(
    followsLatest({
      traffic: [
        { type: 'TRAFFIC_TARGET_ALLOCATION_TYPE_LATEST', percent: 100 },
      ],
    }),
    true,
  );
  assert.equal(
    followsLatest({
      traffic: [
        {
          type: 'TRAFFIC_TARGET_ALLOCATION_TYPE_REVISION',
          revision: 'api-1',
          percent: 100,
        },
      ],
    }),
    false,
  );
});

const live = (app, marketing, api, rules) => ({
  hosting: {
    app: { site: 'app-site', version: `sites/app-site/versions/${app}` },
    marketing: {
      site: 'mkt-site',
      version: `sites/mkt-site/versions/${marketing}`,
    },
  },
  run: { api: { revision: api } },
  rules: {
    firestore: {
      name: 'cloud.firestore',
      ruleset: `projects/p/rulesets/${rules}`,
    },
  },
  render: { image_digest: 'sha256:abc' },
});

const manifest = (release, liveState, previous, deployed) =>
  buildManifest({
    release,
    commit: 'c',
    environment: 'production',
    project: 'p',
    createdAt: 't',
    live: liveState,
    previous,
    deployed,
  });

test('a marketing-only release carries the app surfaces forward', () => {
  const first = manifest(
    'v2026.10.13.1',
    live('a1', 'm1', 'api-1', 'r1'),
    null,
    ['app', 'marketing'],
  );
  const second = manifest(
    'v2026.10.13.2',
    live('a1', 'm2', 'api-1', 'r1'),
    first,
    ['marketing'],
  );
  assert.equal(second.hosting.marketing.release, 'v2026.10.13.2');
  assert.equal(second.hosting.app.release, 'v2026.10.13.1');
  assert.equal(second.run.api.release, 'v2026.10.13.1');
  assert.equal(second.rules.firestore.release, 'v2026.10.13.1');
});

test('an artifact that changed outside a release is not claimed by it', () => {
  const first = manifest(
    'v2026.10.13.1',
    live('a1', 'm1', 'api-1', 'r1'),
    null,
    ['app', 'marketing'],
  );
  // The API moved (a hand deploy) but this run only deployed marketing.
  const second = manifest(
    'v2026.10.13.2',
    live('a1', 'm2', 'api-9', 'r1'),
    first,
    ['marketing'],
  );
  assert.equal(second.run.api.release, null);
});

test('the rules release name survives attribution', () => {
  const m = manifest('v1', live('a1', 'm1', 'api-1', 'r1'), null, ['app']);
  assert.equal(m.rules.firestore.name, 'cloud.firestore');
  assert.equal(m.rules.firestore.release, 'v1');
  assert.equal(rollbackPlan(m, null, 'app').at(-1).name, 'cloud.firestore');
});

test('rollback restores the SPA first, then the API, then rules, skipping what is live', () => {
  const target = manifest('v1', live('a1', 'm1', 'api-1', 'r1'), null, [
    'app',
    'marketing',
  ]);
  const current = manifest('v2', live('a2', 'm1', 'api-2', 'r2'), null, [
    'app',
    'marketing',
  ]);
  const steps = rollbackPlan(target, current);
  assert.deepEqual(
    steps.map((s) => `${s.kind}:${s.key}:${s.noop}`),
    [
      'hosting:app:false',
      'hosting:marketing:true',
      'run:api:false',
      'rules:firestore:false',
    ],
  );
});

test('a surface filter restores only that surface', () => {
  const target = manifest('v1', live('a1', 'm1', 'api-1', 'r1'), null, [
    'app',
    'marketing',
  ]);
  assert.deepEqual(
    rollbackPlan(target, null, 'marketing').map((s) => s.key),
    ['marketing'],
  );
  assert.deepEqual(
    rollbackPlan(target, null, 'app').map((s) => s.key),
    ['app', 'api', 'firestore'],
  );
});

test('after a full rollback the live record is the target; after a partial one it is a mix', () => {
  const target = manifest('v1', live('a1', 'm1', 'api-1', 'r1'), null, [
    'app',
    'marketing',
  ]);
  const current = manifest('v2', live('a2', 'm2', 'api-2', 'r2'), null, [
    'app',
    'marketing',
  ]);

  const full = liveAfterRollback(
    current,
    target,
    rollbackPlan(target, current),
    'all',
    't',
  );
  assert.equal(full.release, 'v1');
  assert.equal(full.run.api.revision, 'api-1');
  assert.deepEqual(full.rolled_back, { from: 'v2', at: 't' });

  const steps = rollbackPlan(target, current, 'marketing');
  const partial = liveAfterRollback(current, target, steps, 'marketing', 't');
  assert.equal(partial.release, 'v2');
  assert.equal(
    partial.hosting.marketing.version,
    target.hosting.marketing.version,
  );
  assert.equal(partial.run.api.revision, 'api-2');
});
