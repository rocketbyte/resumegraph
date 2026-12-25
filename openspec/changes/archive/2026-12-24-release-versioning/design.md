## Context

`ci.yml` deploys production from `main` in two independent jobs: `deploy` (Hosting `app`, the
functions, Firestore/Storage rules) and `deploy-marketing` (Hosting `marketing`). The commit SHA
is the Sentry release on both the SPA and the API, and nothing else names a deploy.

Everything a rollback needs already exists and is retained by the platforms:

- **Hosting** keeps every release of the live channel (`retainedReleaseCount: 999999` on
  `resume-graph-app`); a past version can be re-released by name without a rebuild.
- **Cloud Run** keeps every revision of `api`, `apiwork` and the sweeps (141 for `api` today) and
  can route 100% of traffic to any of them.
- **Firebase Rules** keeps rulesets; `releases/cloud.firestore` and
  `releases/firebase.storage/<bucket>` point at one each and can be re-pointed.

What is missing is a name that ties one of each together, a record of it, a single action that
restores it, and protection against the next deploy undoing it.

The second project, `resume-graph-stack-staging` (load testing, deployed by hand), is used to
prove the flow end to end before production adopts it.

## Goals / Non-Goals

**Goals:**

- A human-meaningful name for what is live, on every surface.
- Restore any recent release across every surface in one action, in about a minute, without a
  rebuild.
- Make the unsafe outcomes impossible or loud: half a rollback, a rollback undone by the next
  merge, a rollback to artifacts that no longer exist.

**Non-Goals:** see the proposal (contract SemVer, staging releases, data/secret rollback,
automatic rollback).

## Decisions

### D1. Calendar versions for deploys: `vYYYY.MM.DD.N`

UTC date of the deploy, `N` the 1-based count of releases that day. Computed by
`tools/release/release.mjs next-version` from the existing `v*` tags.

- _Alternative — SemVer via release-please/changesets._ Rejected for the deployed app: nobody
  installs it or chooses a version, so MAJOR/MINOR carry no information and every release needs a
  judgement. SemVer is kept for published contracts (D10).
- _Alternative — the SHA alone._ Not orderable, not sayable, not dateable.

Two pushes in quick succession must not compute the same `N`, so push and dispatch runs of the
workflow share one concurrency group (`ci-main`, not cancelled). Pull-request runs keep a
per-run group, which is today's behaviour.

The version is computed **before** deploying (so it can be baked into the SPA and the API) and
tagged **after** every deploy job succeeded. A failed run tags nothing, and the next run reuses
the number; the only trace of the failed attempt is a Hosting message or a revision env var
carrying that version, which the manifest supersedes.

### D2. A release is a snapshot of everything live

Each production run that deployed anything ends with a `release` job that reads the **live**
identifiers from the platforms — not from deploy output — and writes the manifest:

```json
{
  "schema": 1,
  "release": "v2026.10.13.1",
  "commit": "<sha>",
  "environment": "production",
  "project": "resume-graph-stack",
  "created_at": "…",
  "run_url": "…",
  "hosting": { "app": { "site": "resume-graph-app", "version": "sites/…/versions/…", "release": "v…" }, "marketing": { … } },
  "run": { "api": { "revision": "api-00142-lav", "release": "v…" }, "apiwork": { … }, "accountdeletionsweep": { … }, "guestexpirysweep": { … } },
  "rules": { "firestore": { "name": "cloud.firestore", "ruleset": "projects/…/rulesets/…" }, "storage": { … } },
  "render": { "image_digest": "sha256:…" }
}
```

Each entry's `release` is the release that **deployed** that artifact: the new version when the
identifier changed since the previous manifest, carried forward when it did not, `null` when
unknown (the first manifest). That is how a marketing-only release still records the API that is
serving, and how `/health` can be checked against the right version after a rollback.

- _Alternative — tag per surface (`app-v…`, `marketing-v…`)._ Rejected: a rollback would again
  mean choosing compatible pairs by hand, which is the problem being solved.

### D3. Where the manifest lives

The authoritative copy is `gs://<project>-releases/manifests/<release>.json`, with
`current.json` pointing at what is live. The deployer already authenticates to the project, the
bucket has object versioning, and rollback does not depend on GitHub's release assets. The
GitHub Release carries a copy for people.

### D4. Every surface reports its release

- **API**: `CVGS_VERSION` in `.env.deploy`; `/health` adds `release` when set. Absent locally and
  in tests, so the response is unchanged there.
- **SPA**: `VITE_RELEASE_VERSION` at build time; Vite injects `<meta name="cvgs-release">` into
  `index.html` only when set. No script, so the CSP hash is untouched.
- **Hosting**: `firebase deploy -m <release>` sets the release message.
- **Sentry** keeps the commit SHA (`observability` unchanged); the manifest maps both ways.

### D5. Rollback order and steps

`release.mjs rollback --to <release>` (and the `Rollback` workflow around it):

1. **Load** the target manifest and `current.json`.
2. **Preflight** — every Hosting version is `FINALIZED`, every revision exists, every ruleset
   exists. Any miss fails before anything changes and points at the rebuild path (D8).
3. **SPA first** (Hosting `app`, then `marketing`), **then the API services**, **then rules**.
   An older SPA keeps working against a newer API (D9); a newer SPA against an older API may call
   a route that does not exist yet. Rules last because rules only grow (D9).
4. **Verify** — `/health` reports the target's API release (when known) and every service routes
   100% to the manifest's revision.
5. **Record** — `events/<timestamp>-rollback.json`, `current.json` = the target with
   `rolled_back_from`, and the freeze (D6).

`--surfaces app|marketing|all` (default `all`) and `--dry-run` (print the plan, change nothing).
A rollback does not create a tag: tags name builds, and nothing was built.

Cloud Run traffic is moved with `gcloud run services update-traffic --to-revisions=<rev>=100`,
the documented path for a Functions v2 service. Hosting uses
`POST sites/<site>/channels/live/releases?versionName=…`; rules use `PATCH releases/<name>`.

### D6. A rollback freezes deploys

Without a freeze, the next merge to `main` deploys new revisions and Hosting releases and the
rollback is undone without anyone deciding to. The rollback writes
`gs://<project>-releases/freeze.json` (release, reason, actor, time). Both deploy jobs check it
first and fail with the reason while it exists. It is lifted by dispatching CI with
`lift_freeze: true` once the fix is merged — a deliberate act, logged in the run.

A pinned traffic split also survives a deploy (Cloud Run keeps a revision pin), so after every
production functions deploy the job routes each service back to its latest revision. The freeze is
what stops that from happening by accident.

- _Alternative — a repository variable as the flag._ `GITHUB_TOKEN` cannot write variables; a
  PAT is a long-lived secret for a one-bit flag.

### D7. Tooling shape

`tools/release/` holds plain Node ESM scripts, like `tools/load-test`:

- `lib.mjs` — pure logic: version naming, manifest construction (carry-forward), rollback plan
  and its order, preflight evaluation. Unit-tested with `node --test`.
- `gcp.mjs` — thin REST calls (Hosting, Cloud Run v2, Firebase Rules, Cloud Storage) with an
  access token from `gcloud auth print-access-token`, and `gcloud run services update-traffic`
  for routing. Every request carries `x-goog-user-project` so the same code runs with a service
  account in CI and with a user's credentials locally.
- `release.mjs` — the CLI: `next-version`, `snapshot`, `rollback`, `freeze-check`, `unfreeze`,
  `route-latest`.

No Nx project and no dependency: the scripts run before `pnpm install` would be useful and must
keep working when the app does not build.

### D8. When a release can no longer be restored in place

Retention makes this rare (Hosting keeps 999999 releases; revisions are not pruned by the
deploy), but preflight still checks. The fallback is CI's `workflow_dispatch` with `ref: <tag>`:
it runs the normal checks and deploys that commit as a **new** release — the honest description
of a rebuild. A `git revert` through a PR remains the way to fix forward.

### D9. Compatibility rules that make rollback safe

Documented in `apps/api/README.md`:

- **N-1 API**: the API serves the previous release's SPA (open tabs already rely on this).
- **Expand, then contract** for stored data: a release that adds a field may not depend on it
  being present; the release that stops writing a field comes later than the one that stops
  reading it.
- **Additive rules and indexes** within a release; removal is its own release.
- **Read tolerance**: a stored document with a field the code does not know must still parse.
  Verified for the stored-run schema by a test.

### D10. SemVer for published contracts (recorded for later changes)

Not implemented here — there is nothing published yet. When `developer-api-v1` publishes the
OpenAPI document and the SDK:

- **URL major**: `/v1`. A breaking change ships as `/v2` alongside `/v1`, which is announced
  deprecated with `Deprecation` and `Sunset` headers and kept for a stated period.
- **OpenAPI `info.version`**: SemVer. Additive changes bump MINOR, documentation and fixes PATCH.
  CI diffs the generated document against the last published one (oasdiff) and fails a breaking
  change that does not bump MAJOR.
- **SDK** (`@resumegraph/sdk`): SemVer, released by changesets, tagged `sdk-vX.Y.Z` — a tag
  namespace that never collides with `v<date>` deploy tags.
- Each deploy's release notes state the contract version it serves; the two version lines move
  independently.

## Risks / Trade-offs

- [A pinned traffic split outlives the next deploy] → confirmed on staging (2026-10-13): after a
  rollback, `firebase deploy` reported success and created a ready revision that served **no**
  traffic, `/health` still naming the rolled-back release. `route-latest` after every functions
  deploy, and the deploy job's `/health` release check, are what make that impossible to miss.
- [Rollback across a data change] → D9 rules; the rollback workflow asks for a reason, and the
  runbook says to check the target release's notes for data changes first.
- [A failed tag/manifest step after a successful deploy] → the `release` job fails red; the deploy
  stands, and re-running the job snapshots the same live state.
- [Concurrent pushes] → one `ci-main` concurrency group; a superseded pending run is dropped,
  which is today's behaviour for the deploy jobs.
- [Secrets are not versioned with the release] → out of scope; recorded in the runbook.

## Migration Plan

1. Merge the tooling, `/health` release and SPA meta — inert until CI sets the values.
2. Create `gs://resume-graph-stack-staging-releases`; deploy staging twice and roll back between
   them with the scripts (the end-to-end proof).
3. Create `gs://resume-graph-stack-releases`, grant `gh-deployer` `roles/storage.objectAdmin` on
   it.
4. Merge the CI changes. The first production run writes the first manifest (carried-forward
   `release` fields are `null`) and the first tag.

Backing out: revert the CI change. Tags, manifests and the bucket are inert on their own.

## Open Questions

- None blocking. Staging pre-release tags (`-rc.N`) and promotion belong to the staging change.
