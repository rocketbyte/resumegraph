# release-versioning

## Why

Production has no notion of a release. There are no tags, every `package.json` says `0.0.x`, and
the only identifier is the commit SHA in Sentry. Rolling back means finding, by hand, which
Hosting release and which Cloud Run revisions of `api` and `apiwork` came from the same commit,
switching each one separately — and then watching the next merge to `main` silently undo it,
because `firebase deploy` routes traffic back to the newest revision. Rolling back one side alone
reproduces the template-chooser drift CI already guards against (SPA and API catalogs disagree).

## What Changes

- **Calendar-versioned releases.** Every successful production deploy is a release named
  `vYYYY.MM.DD.N` (UTC date, per-day counter), tagged on the deployed commit and published as a
  GitHub Release with generated notes.
- **A release is a snapshot of everything live**, not of what changed: the Hosting versions of
  `app` and `marketing`, the serving revisions of `api`, `apiwork` and both scheduled sweeps, the
  Firestore and Storage rulesets, and the render image digest. The snapshot (the **release
  manifest**) is stored in a releases bucket in the project and attached to the GitHub Release.
- **Every surface says which release it is**: the SPA (`<meta name="cvgs-release">`), the API
  (`/health` → `release`), and the Hosting release message.
- **One-action rollback.** A `Rollback` workflow restores a named release across every surface
  together — SPA first, then the API services, then rules — verifies `/health` and the catalog
  invariant, and records the event. No rebuild when the release's artifacts still exist; a rebuild
  from the tag when they do not.
- **Deploy freeze.** A rollback freezes automatic production deploys until someone lifts it, so
  the next merge cannot undo the rollback unnoticed.
- **Compatibility rules that make rollback safe**: the API serves the previous SPA, stored data
  changes are expand-then-contract, and security rules change additively.

## Non-goals

- **SemVer for published contracts** (developer API OpenAPI document, SDK, `/vN` URLs). There is
  no published contract yet; the policy is recorded in `design.md` and becomes a requirement of
  the first change that publishes one (`developer-api-v1`).
- Staging releases (`-rc.N` pre-release tags, promotion of a tested commit). The tooling is
  environment-parameterized, but wiring a staging deploy belongs to the staging change.
- Rolling back data. A release restores code, configuration and rules; documents written by a
  newer release stay written, which is why the compatibility rules exist.
- Rolling back secrets or the render service image (recorded in the manifest, restored only by
  hand).
- Automatic rollback on failed health signals.

## Capabilities

### New Capabilities

- `release-management`: calendar-versioned production releases, the release manifest, release
  identity on every surface, one-action rollback with a deploy freeze, retention of restorable
  releases, and the cross-release compatibility rules.

### Modified Capabilities

(none — `observability` keeps the commit SHA as the Sentry release; the manifest maps version ↔
commit.)

## Impact

- **Owner:** `release-management` is introduced here. No port or adapter: this is CI and
  operations tooling (`.github/workflows/`, `tools/release/`), outside the clean-architecture
  layers.
- **Code:** `.github/workflows/ci.yml` (version, snapshot, freeze check, tag), new
  `.github/workflows/rollback.yml`, `tools/release/` (Node scripts), `apps/api/src/app.ts`
  (`/health` release), `apps/web` (release meta), `apps/api/README.md` (runbook).
- **Infrastructure:** one private bucket per project, `<project>-releases` (uniform access,
  object versioning), writable by the deployer service account. The deploy job needs
  `contents: write` to tag.
- **Cost:** negligible — a few KB per release in Cloud Storage; retained Cloud Run revisions are
  not billed while serving no traffic.
- **PII:** none. Manifests hold resource identifiers, commit SHAs, timestamps and the GitHub actor
  who triggered a rollback — never request data or configuration values.
- **LLM:** none.
