## 1. Release tooling (tools/release, workspace)

- [x] 1.1 `tools/release/lib.mjs`: version naming (`nextVersion`), manifest construction with
      carry-forward attribution, rollback plan (order SPA → API → rules, surface filter), preflight
      evaluation, and the "serving revision" read from a Cloud Run service
- [x] 1.2 `tools/release/lib.test.mjs` (`node --test`): naming across days and counters, carry-forward,
      plan order and filters, preflight misses
- [x] 1.3 `tools/release/gcp.mjs`: access token via gcloud; Hosting, Cloud Run v2, Firebase Rules and
      Cloud Storage calls with `x-goog-user-project`; traffic moves via `gcloud run services
update-traffic`
- [x] 1.4 `tools/release/release.mjs` CLI: `next-version`, `snapshot`, `rollback` (`--to`,
      `--surfaces`, `--dry-run`, `--reason`, `--actor`), `freeze-check`, `unfreeze`,
      `route-latest`; environment config (project, sites, services, rules, bucket, health URL) per `--env`

## 2. Every surface reports its release

- [x] 2.1 apps/api: `/health` includes `release` from `CVGS_VERSION` when set; test both cases
- [x] 2.2 apps/web: Vite injects `<meta name="cvgs-release">` from `VITE_RELEASE_VERSION` only when set
- [x] 2.3 libs/core: test that stored-run schemas ignore an unknown field (read tolerance)

## 3. Production workflow (.github/workflows, workspace)

- [x] 3.1 `ci.yml`: `ci-main` concurrency for push/dispatch runs; dispatch inputs `lift_freeze` and `ref`
- [x] 3.2 `changes` job computes the release name from tags; deploy jobs write `CVGS_VERSION` and
      `VITE_RELEASE_VERSION`, pass `-m <release>` to `firebase deploy`
- [x] 3.3 Deploy jobs: freeze check (or lift on request) before deploying; `route-latest` after the
      functions deploy
- [x] 3.4 `release` job: snapshot to the releases bucket, tag, GitHub Release with the manifest
- [x] 3.5 `rollback.yml`: dispatch inputs (release defaulting to `previous`, surfaces, reason,
      dry_run), `production` environment, runs `release.mjs rollback`, plan on the run summary; each
      GitHub Release and deploy summary links to it

## 4. End-to-end proof on `resume-graph-stack-staging`

- [x] 4.1 Create `gs://resume-graph-stack-staging-releases` (uniform access, versioning) and the
      staging Hosting target
- [x] 4.2 Deploy release A (functions, rules, Hosting), snapshot; deploy release B, snapshot
- [x] 4.3 Dry-run then roll back to A; verify Hosting, revisions, rules and `/health`; verify freeze
- [x] 4.4 Lift the freeze, deploy again, confirm `route-latest` returns traffic to the newest revision

## 5. Production enablement and docs

- [x] 5.1 Create `gs://resume-graph-stack-releases`; grant `gh-deployer` `roles/storage.objectAdmin` on it
- [x] 5.2 `apps/api/README.md`: Releases and rollback runbook (workflow, manual fallback, freeze,
      compatibility rules, what a rollback does not undo)
- [x] 5.3 ROADMAP row and `order`; `openspec validate release-versioning --strict`
