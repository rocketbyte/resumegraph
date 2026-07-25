# @cvgs/api

The Hono API for cv-graph-stack, deployed as **one** Cloud Functions v2 HTTPS
function (`index.ts` → `api`). The whole LangGraph pipeline runs in-process behind
these routes (added by `runs-api`). One `app` definition (`app.ts`) is served three
ways: local `serve`, the Firebase emulator, and the deployed function.

## Local development

**This is the cheapest way to run the product, and the recommended one for
personal use.** Nothing touches Google Cloud, so there is no Firebase bill, no
billing account, and no Blaze plan — the only cost is your own Anthropic tokens
(~$0.09 per completed run). Deploying is a separate decision; see
"Deploying to Firebase" below.

```bash
# Terminal 1 - API with in-process stores (no Firebase at all).
# `.env` already sets CVGS_STORE=memory and CVGS_AUTH=dev.
pnpm nx serve api            # -> http://localhost:3000/health

# Terminal 2 - the SPA.
pnpm nx serve web            # -> http://localhost:4200
```

In dev mode the SPA identifies itself with the `x-owner-id` header
(`VITE_DEV_OWNER`) instead of a Firebase ID token, so no Auth setup is needed.
The only thing you must supply is a funded `ANTHROPIC_API_KEY` in `.env`.

```bash
# Other ways to run it:

# Full stack against the Firebase emulator suite (Auth, Firestore, Storage,
# Functions, UI) — offline, no cloud project or credentials. Requires Java.
pnpm emulate                 # project: demo-cvgs; UI on :4000, functions on :5001
pnpm emulate:persist         # same, but import/export emulator state to ./.emulator-data
pnpm emulate:reset           # clear persisted emulator state
```

The Admin SDK (`firebase.ts`) auto-targets the emulators when these env vars are set
(see `.env.example`): `FIRESTORE_EMULATOR_HOST`, `FIREBASE_AUTH_EMULATOR_HOST`,
`STORAGE_EMULATOR_HOST`. With them unset it uses the runtime service account.

Tests do **not** require the emulator or Java — unit tests use fakes, so
`pnpm nx run-many -t test` is green offline.

## Reusing a resume the candidate already provided (#20)

Every accepted intake is recorded as an owner-scoped **source resume** — filename,
content type, date, and a reference to the original already stored in Cloud
Storage. No resume text is kept on the record; the stored original stays the
single copy.

```http
GET  /resumes/sources?limit=3   → [{ id, filename?, content_type, created_at }]
POST /intake/resume { "resume_id": "<id>" }
                                → { resume_ref, resume_text, resume_id }
```

`limit` defaults to 3 and is clamped to 1–10 server-side. Resolving a
`resume_id` reads the stored original and re-extracts its text locally (`unpdf`,
**no model call**); it stores no second copy and records no second entry. An id
that is unknown, owned by another user, or whose original is gone returns 404 —
the three cases are indistinguishable by design.

The upload and paste variants of `POST /intake/resume` are unchanged apart from
the additive `resume_id` in the response.

## Streaming note

The 60–120s writer streams over SSE. The SPA calls that endpoint on this function's
**direct URL** (`VITE_API_BASE_URL`), never through a Firebase Hosting rewrite —
Hosting caps proxied requests at 60s. `firebase.json` deliberately has no rewrite
proxying the API through Hosting.

## Deploying to Firebase

**First deploy only** — store the credentials in Secret Manager and write the non-secret config:

```sh
firebase functions:secrets:set ANTHROPIC_API_KEY
firebase functions:secrets:set STRIPE_SECRET_KEY        # only if billing is enabled
cp apps/api/.env.deploy.example apps/api/.env.deploy    # then set CVGS_CORS_ORIGIN
```

Secrets and non-secret config travel different paths on purpose. Secrets are bound to the
function (`secrets: [...]` in `main.ts`) and delivered from Secret Manager at runtime. Everything
else lives in `apps/api/.env.deploy`, which `nx run api:package` copies into the artifact as
`dist/.env` — it cannot be committed inside `dist/`, because that directory is regenerated on
every build.

```sh
pnpm nx run api:package     # prune + workspace_modules + .env  (the predeploy hook runs this)
pnpm nx build web
firebase deploy
```

`CVGS_CORS_ORIGIN` is required outside dev. Without it the API refuses to serve a wildcard
origin and the SPA cannot reach it; the error names the variable in the function logs.

Point the SPA at the function's **direct URL** (`VITE_API_BASE_URL`), never a Hosting rewrite —
Hosting caps proxied requests at 60s and the writer call runs 60–120s.

### Continuous deployment (GitHub Actions)

`.github/workflows/ci.yml` deploys automatically on every push to `main`, but **only after** the
`main` job (lint/typecheck/test/build) is green. The `deploy` job builds the SPA, writes
`apps/api/.env.deploy`, and runs `firebase deploy --project prod` (Hosting + Functions +
Firestore/Storage rules). Concurrent prod deploys are serialized, and the job uses a
`production` GitHub Environment, so you can require a manual approval or restrict it to `main` in
repo settings.

**One-time setup** — in **Settings → Secrets and variables → Actions**:

| Kind     | Name                        | Value                                                         |
| -------- | --------------------------- | ------------------------------------------------------------- |
| Secret   | `FIREBASE_SERVICE_ACCOUNT`  | JSON key of a deploy service account (below)                  |
| Variable | `VITE_API_BASE_URL`         | the function's direct URL (e.g. the Cloud Run URL)            |
| Variable | `VITE_FIREBASE_API_KEY`     | Firebase web API key (public client value)                    |
| Variable | `VITE_FIREBASE_AUTH_DOMAIN` | `<project>.firebaseapp.com`                                   |
| Variable | `VITE_FIREBASE_PROJECT_ID`  | `resume-graph-stack`                                          |
| Variable | `CVGS_CORS_ORIGIN`          | the Hosting origin, e.g. `https://resume-graph-stack.web.app` |

And once, from a machine already authenticated to the project, set the runtime **secrets** (they
live in Secret Manager, not in CI — CI never sees them):

```sh
firebase functions:secrets:set ANTHROPIC_API_KEY
firebase functions:secrets:set STRIPE_SECRET_KEY   # only if billing is enabled
```

**Deploy service account.** Create one and download a JSON key into `FIREBASE_SERVICE_ACCOUNT`:

```sh
PROJECT=resume-graph-stack
gcloud iam service-accounts create gh-deployer --project "$PROJECT" \
  --display-name "GitHub Actions deployer"
SA="gh-deployer@${PROJECT}.iam.gserviceaccount.com"
for ROLE in \
  roles/firebasehosting.admin \
  roles/cloudfunctions.admin \
  roles/run.admin \
  roles/cloudbuild.builds.editor \
  roles/artifactregistry.admin \
  roles/datastore.owner \
  roles/firebaserules.admin \
  roles/serviceusage.serviceUsageConsumer \
  roles/iam.serviceAccountUser \
  roles/secretmanager.admin ; do
  gcloud projects add-iam-policy-binding "$PROJECT" --member "serviceAccount:${SA}" --role "$ROLE"
done
gcloud iam service-accounts keys create key.json --iam-account "$SA"   # paste key.json into the secret, then delete it
```

The `iam.serviceAccountUser` role lets the deployer act as the Functions runtime service account;
`secretmanager.admin` lets `firebase deploy` grant that runtime account access to the bound
secrets. (For a keyless setup, use Workload Identity Federation with
`google-github-actions/auth` instead of a JSON key — same roles.)

**Pull-request previews.** The `preview` job deploys the SPA to an ephemeral Firebase Hosting
**preview channel** (`pr-<number>`, auto-expiring after 7 days) and comments the temporary URL on
the PR — reusing the same `FIREBASE_SERVICE_ACCOUNT` secret and `VITE_*` variables. It runs only
on same-repo PRs, since fork PRs cannot read repository secrets. Previews are **hosting only**:
the API is not redeployed, so a PR that changes `apps/api` is previewed against the API already
in production.

The API accepts preview channels of the same Hosting site: when `CVGS_CORS_ORIGIN` is a
`web.app` / `firebaseapp.com` origin, `<site>--<channel>-<hash>` on that apex passes CORS too
(`apps/api/src/app.ts`). Set `CVGS_CORS_ORIGIN` to a custom domain and that widening does not
apply — the channel host is unrelated to it, so previews lose API access.

Two things previews still need, per preview URL:

- **Sign-in.** Firebase Auth trusts only its authorized domains, and the list takes no
  wildcards. Add the channel domain under **Authentication → Settings → Authorized domains**.
- **A deliberate choice about data.** `VITE_API_BASE_URL` points at the deployed API, so a
  preview reads and writes **production** Firestore. Until `pii-retention-deletion` (#19) ships
  there is no delete path for what a preview session stores — don't exercise resume intake or
  interview flows from a preview against prod.

> **Note.** Deploying stores resume text and interview answers with **no retention TTL and no
> delete path** until `pii-retention-deletion` (#19) ships. The metering gate (#8) is what stands
> between the deployed billable endpoints and unbounded spend.

### Emulator and Java

`firebase-tools` 15.x requires **JDK 21+**. If `java -version` reports older, point the emulator
at a newer JDK explicitly:

```sh
JAVA_HOME=/Library/Java/JavaVirtualMachines/jdk-22.jdk/Contents/Home pnpm emulate
```

Run the API against the suite with the real adapters — omit `CVGS_STORE=memory`, or the
Firestore and Cloud Storage adapters are swapped out for in-memory fakes and nothing is proven:

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 \
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 \
STORAGE_EMULATOR_HOST=http://127.0.0.1:9199 \
GOOGLE_CLOUD_PROJECT=demo-cvgs CVGS_AUTH=dev \
node apps/api/dist/main.js
```
