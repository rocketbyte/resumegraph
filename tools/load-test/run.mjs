#!/usr/bin/env node
/**
 * Load test for a STAGING deployment (`production-capacity`, #98).
 *
 * Drives the real flow — profile, usage, analysis, the streamed rewrite, the
 * library — with virtual users signed in through Firebase Auth, and reports
 * latency percentiles and failures per endpoint.
 *
 * The staging API must run with `CVGS_LLM=fake` and `CVGS_LOAD_TEST=1`: the
 * model is canned (no spend) and the allowance never refuses. The production API
 * refuses to serve with either set, and this script refuses a target it cannot
 * see is a load-test deployment. NEVER point it at production.
 *
 * Usage:
 *   node tools/load-test/run.mjs \
 *     --api https://api-xxxx-uc.a.run.app \
 *     --work https://apiwork-xxxx-uc.a.run.app \
 *     --firebase-key <staging web API key> \
 *     [--users 50] [--vus 50] [--duration 300] [--ramp 60] [--cleanup]
 *
 * Users are created once and remembered in tools/load-test/.users.json
 * (git-ignored): Firebase Auth allows about 100 sign-ups per hour per IP, so a
 * second run reuses them. `--cleanup` deletes every one through DELETE /me,
 * which also exercises account deletion under load.
 */
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

const args = parseArgs(process.argv.slice(2));
const API = required('api').replace(/\/$/, '');
const WORK = (args.work ?? args.api).replace(/\/$/, '');
const KEY = required('firebase-key');
const USERS = Number(args.users ?? 50);
const VUS = Number(args.vus ?? USERS);
const DURATION_S = Number(args.duration ?? 300);
const RAMP_S = Number(args.ramp ?? 60);
const STORE = join(dirname(fileURLToPath(import.meta.url)), '.users.json');

// Names the canned resume's employer, so the writer's grounding check passes
// against the fake model's output.
const RESUME = `Ada Lovelace
SRE at Acme Corp (2020-01 – Present)
- Ran Kubernetes clusters in production serving 40M requests a day
- Managed all infrastructure with Terraform across three regions
- Cut incident response time by 35% with runbooks and paging hygiene
Skills: Kubernetes, Terraform, Go, Python, Prometheus`;
const JOB = `Senior Site Reliability Engineer at Globex.
Must have: operate Kubernetes in production; manage infrastructure with Terraform.
Nice to have: Go.`;

// ── Metrics ──────────────────────────────────────────────────────────────────
const samples = new Map(); // endpoint -> { ms: number[], statuses: Map }
function record(endpoint, ms, status) {
  const entry = samples.get(endpoint) ?? { ms: [], statuses: new Map() };
  entry.ms.push(ms);
  entry.statuses.set(status, (entry.statuses.get(status) ?? 0) + 1);
  samples.set(endpoint, entry);
}
const pct = (sorted, p) =>
  sorted.length
    ? sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))]
    : 0;

// ── Auth ─────────────────────────────────────────────────────────────────────
async function identity(path, body) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:${path}?key=${KEY}`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    },
  );
  const json = await res.json();
  if (!res.ok) throw new Error(`${path}: ${json.error?.message ?? res.status}`);
  return json;
}

async function signIn(user) {
  const { idToken } = await identity('signInWithPassword', {
    email: user.email,
    password: user.password,
    returnSecureToken: true,
  });
  user.token = idToken;
  user.tokenAt = Date.now();
  return user;
}

async function loadUsers() {
  const known = existsSync(STORE)
    ? JSON.parse(readFileSync(STORE, 'utf8'))
    : [];
  while (known.length < USERS) {
    const email = `loadtest+${randomBytes(6).toString('hex')}@example.invalid`;
    const password = randomBytes(18).toString('base64url');
    await identity('signUp', { email, password, returnSecureToken: true });
    known.push({ email, password });
    writeFileSync(STORE, JSON.stringify(known, null, 2));
  }
  const users = known.slice(0, USERS);
  for (const user of users) await signIn(user);
  return users;
}

/** ID tokens last an hour; refresh well before. */
async function token(user) {
  if (Date.now() - user.tokenAt > 45 * 60 * 1000) await signIn(user);
  return user.token;
}

// ── Requests ─────────────────────────────────────────────────────────────────
async function call(user, endpoint, base, path, init = {}) {
  const started = performance.now();
  let status = 'network';
  try {
    const res = await fetch(`${base}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${await token(user)}`,
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...init.headers,
      },
    });
    status = res.status;
    const body = init.stream
      ? await readStream(res, endpoint, started)
      : await res.text();
    return { status, body };
  } catch (error) {
    return { status, error };
  } finally {
    record(endpoint, performance.now() - started, status);
  }
}

/** Reads an SSE response to its end; records time to first delta separately. */
async function readStream(res, endpoint, started) {
  if (!res.body) return '';
  const decoder = new TextDecoder();
  let text = '';
  let first = true;
  for await (const chunk of res.body) {
    if (first) {
      record(
        `${endpoint} (first byte)`,
        performance.now() - started,
        res.status,
      );
      first = false;
    }
    text += decoder.decode(chunk, { stream: true });
  }
  return text;
}

async function iteration(user) {
  await call(user, 'GET /me', API, '/me');
  await call(user, 'GET /usage', API, '/usage');
  const created = await call(user, 'POST /runs', WORK, '/runs', {
    method: 'POST',
    body: JSON.stringify({ resume_text: RESUME, job_text: JOB }),
  });
  if (created.status === 200) {
    const run = JSON.parse(created.body);
    const answers = run.questions.map((q) => ({
      requirement_id: q.requirement_id,
      answer:
        'Yes — I did this every day for three years at Acme, on call for it.',
    }));
    const written = await call(
      user,
      'POST /runs/:id/answers',
      WORK,
      `/runs/${run.run_id}/answers`,
      {
        method: 'POST',
        body: JSON.stringify({ answers }),
        stream: true,
      },
    );
    if (
      typeof written.body === 'string' &&
      written.body.includes('event: error')
    ) {
      record('stream error event', 0, 'error');
    }
  }
  await call(user, 'GET /runs', API, '/runs');
}

// ── Run ──────────────────────────────────────────────────────────────────────
/** Refuses anything that is not a load-test deployment — production never says it is. */
async function preflight() {
  for (const base of new Set([API, WORK])) {
    const res = await fetch(`${base}/health`);
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.mode !== 'load-test') {
      throw new Error(
        `${base} is not a load-test deployment (needs CVGS_LLM=fake and CVGS_LOAD_TEST=1). Refusing.`,
      );
    }
  }
}

async function main() {
  await preflight();
  console.log(`preparing ${USERS} users…`);
  const users = await loadUsers();

  if (args.cleanup) {
    for (const user of users) {
      await signIn(user); // DELETE /me needs a sign-in under five minutes old
      await call(user, 'DELETE /me', API, '/me', { method: 'DELETE' });
    }
    unlinkSync(STORE);
    report();
    return;
  }

  console.log(
    `ramping to ${VUS} virtual users over ${RAMP_S}s, running ${DURATION_S}s…`,
  );
  const deadline = Date.now() + DURATION_S * 1000;
  const workers = Array.from({ length: VUS }, async (_, i) => {
    await sleep((RAMP_S * 1000 * i) / Math.max(1, VUS));
    const user = users[i % users.length];
    while (Date.now() < deadline) await iteration(user);
  });
  const ticker = setInterval(() => process.stdout.write('.'), 5000);
  await Promise.all(workers);
  clearInterval(ticker);
  report();
}

function report() {
  console.log('\n');
  const rows = [...samples.entries()].map(([endpoint, { ms, statuses }]) => {
    const sorted = [...ms].sort((a, b) => a - b);
    const ok = [...statuses.entries()]
      .filter(([s]) => typeof s === 'number' && s < 400)
      .reduce((n, [, c]) => n + c, 0);
    return {
      endpoint,
      requests: ms.length,
      'ok %': ((100 * ok) / ms.length).toFixed(1),
      'p50 ms': Math.round(pct(sorted, 50)),
      'p95 ms': Math.round(pct(sorted, 95)),
      'p99 ms': Math.round(pct(sorted, 99)),
      statuses: [...statuses.entries()].map(([s, c]) => `${s}×${c}`).join(' '),
    };
  });
  console.table(rows);
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i].replace(/^--/, '');
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[key] = true;
    else out[key] = argv[++i];
  }
  return out;
}

function required(name) {
  if (!args[name]) {
    console.error(`missing --${name}. See the usage at the top of this file.`);
    process.exit(2);
  }
  return args[name];
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
