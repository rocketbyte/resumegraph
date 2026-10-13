/**
 * Release logic with no I/O: naming, the manifest, and the rollback plan.
 * `release.mjs` does the talking to the platforms (`release-versioning`, #120).
 */

const VERSION = /^v(\d{4})\.(\d{2})\.(\d{2})\.(\d+)$/;

/** The next `vYYYY.MM.DD.N` for `now` (UTC), given every existing tag. */
export function nextVersion(tags, now = new Date()) {
  const day = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, '0'),
    String(now.getUTCDate()).padStart(2, '0'),
  ].join('.');
  let highest = 0;
  for (const tag of tags) {
    const m = VERSION.exec(tag.trim());
    if (m && `${m[1]}.${m[2]}.${m[3]}` === day) {
      highest = Math.max(highest, Number(m[4]));
    }
  }
  return `v${day}.${highest + 1}`;
}

export function isVersion(name) {
  return VERSION.test(name);
}

function versionKey(name) {
  return VERSION.exec(name).slice(1).map(Number);
}

/**
 * The release before `current`: the highest recorded release that sorts below
 * it. After a rollback `current` is the restored release, so asking again goes
 * one further back. Null when there is none.
 */
export function previousRelease(releases, current) {
  const below = releases
    .filter(isVersion)
    .filter((r) => !current || compareVersions(r, current) < 0)
    .sort(compareVersions);
  return below.at(-1) ?? null;
}

export function compareVersions(a, b) {
  const [x, y] = [versionKey(a), versionKey(b)];
  for (let i = 0; i < x.length; i++) {
    if (x[i] !== y[i]) return x[i] - y[i];
  }
  return 0;
}

/**
 * The revision a Cloud Run service (v2 resource) sends all of its traffic to.
 * A split is refused: a release names one revision per service, and a split
 * service is not in a state any release describes.
 */
export function servingRevision(service) {
  const full = (service.trafficStatuses ?? []).find((t) => t.percent === 100);
  if (!full?.revision) {
    throw new Error(
      `${service.name} does not send all traffic to one revision — resolve the split first`,
    );
  }
  return full.revision;
}

/** Whether a service follows its newest revision rather than a pinned one. */
export function followsLatest(service) {
  const traffic = service.traffic ?? [];
  return (
    traffic.length === 1 &&
    traffic[0].type === 'TRAFFIC_TARGET_ALLOCATION_TYPE_LATEST' &&
    traffic[0].percent === 100
  );
}

/** The identifying field of each manifest group, and the surface that deploys it. */
const GROUPS = {
  hosting: { id: 'version', surface: (key) => key },
  run: { id: 'revision', surface: () => 'app' },
  rules: { id: 'ruleset', surface: () => 'app' },
};

/**
 * Builds the manifest from what is live.
 *
 * Each entry names the release that deployed it: carried forward from the
 * previous manifest when the artifact is unchanged; this release when it changed
 * and its surface was deployed by this run; `null` when it changed outside a
 * release (a hand deploy), because claiming it would misattribute it.
 */
export function buildManifest({
  release,
  commit,
  environment,
  project,
  createdAt,
  runUrl,
  live,
  previous,
  deployed,
}) {
  const manifest = {
    schema: 1,
    release,
    commit,
    environment,
    project,
    created_at: createdAt,
    run_url: runUrl ?? null,
    hosting: {},
    run: {},
    rules: {},
    render: { image_digest: live.render?.image_digest ?? null },
  };
  for (const [group, { id, surface }] of Object.entries(GROUPS)) {
    for (const [key, entry] of Object.entries(live[group] ?? {})) {
      const before = previous?.[group]?.[key];
      let by = null;
      if (before && before[id] === entry[id]) by = before.release ?? null;
      else if (deployed.includes(surface(key))) by = release;
      manifest[group][key] = { ...entry, release: by };
    }
  }
  return manifest;
}

/**
 * The ordered steps that restore `target` over `current`.
 *
 * SPA first: an older SPA works against a newer API, never reliably the other
 * way. Rules last: they only ever grow, so the older code runs fine under the
 * newer rules while the API is being switched.
 */
export function rollbackPlan(target, current, surfaces = 'all') {
  const wants = (surface) => surfaces === 'all' || surfaces === surface;
  const steps = [];
  const hostingOrder = ['app', 'marketing'];
  for (const key of hostingOrder) {
    const t = target.hosting?.[key];
    if (!t || !wants(key)) continue;
    steps.push({
      kind: 'hosting',
      key,
      site: t.site,
      version: t.version,
      noop: current?.hosting?.[key]?.version === t.version,
    });
  }
  if (wants('app')) {
    for (const [service, t] of Object.entries(target.run ?? {})) {
      steps.push({
        kind: 'run',
        key: service,
        service,
        revision: t.revision,
        noop: false,
      });
    }
    for (const [key, t] of Object.entries(target.rules ?? {})) {
      steps.push({
        kind: 'rules',
        key,
        name: t.name,
        ruleset: t.ruleset,
        noop: current?.rules?.[key]?.ruleset === t.ruleset,
      });
    }
  }
  return steps;
}

/**
 * What is live once `steps` have restored `target` over `current`. A partial
 * rollback (one surface) leaves a mix no single release describes, so it keeps
 * the current name and says what was rolled back.
 */
export function liveAfterRollback(current, target, steps, surfaces, at) {
  const live = structuredClone(current ?? target);
  for (const step of steps) {
    live[step.kind][step.key] = structuredClone(target[step.kind][step.key]);
  }
  const from = current?.release ?? null;
  if (surfaces === 'all') {
    return {
      ...live,
      release: target.release,
      commit: target.commit,
      rolled_back: { from, at },
    };
  }
  return { ...live, rolled_back: { from, to: target.release, surfaces, at } };
}

/** One line per step, for the log and the dry run. */
export function describeStep(step) {
  const what =
    step.kind === 'hosting'
      ? `Hosting ${step.site} → ${step.version.split('/').pop()}`
      : step.kind === 'run'
        ? `Cloud Run ${step.service} → ${step.revision} (100%)`
        : `Rules ${step.name} → ${step.ruleset.split('/').pop()}`;
  return step.noop ? `${what} (already live)` : what;
}
