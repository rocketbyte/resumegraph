## 1. Make the artifact the deploy hook builds

- [x] 1.1 Add an `api:package` target: depends on `prune`, then copies `apps/api/.env.deploy` into the artifact as `dist/.env` (warns, does not fail, when absent)
- [x] 1.2 `firebase.json`: predeploy runs `pnpm nx run api:package`, not `pnpm nx build api`
- [x] 1.3 Verify the artifact: `dist/` carries `package.json`, `pnpm-lock.yaml`, and `workspace_modules/@cvgs/{core,agents}`

## 2. Credentials into the Functions runtime

- [x] 2.1 `main.ts`: `defineSecret('ANTHROPIC_API_KEY')` and `defineSecret('STRIPE_SECRET_KEY')`, bound via `secrets: [...]` on `onRequest`
- [x] 2.2 `anthropic-llm.ts`: resolve the key inside `structured()`, never in a default parameter — `buildDeps()` runs at module load, which Functions v2 executes during deploy-time discovery with no secret bound
- [x] 2.3 Document `firebase functions:secrets:set` as a first-deploy prerequisite

## 3. Non-secret config into the Functions runtime

- [x] 3.1 `apps/api/.env.deploy.example`: CORS origin (required) + model tier overrides
- [x] 3.2 Git-ignore `apps/api/.env.deploy`
- [x] 3.3 `app.ts`: wildcard CORS only in dev; outside dev an unset `CVGS_CORS_ORIGIN` is reported and no wildcard is served
- [x] 3.4 Report rather than throw — throwing at module load would break deploy-time discovery, the same trap as 2.2

## 4. Tests

- [x] 4.1 `app.spec.ts`: wildcard in dev; refused outside dev with the variable named; configured origin honored and only that origin
- [x] 4.2 `nx run-many -t lint typecheck build test` green (34 api tests)

## 5. Exercise the real adapters against the emulator

The first execution of the Firestore and Cloud Storage adapters in the project's history —
every test to date used in-memory fakes (`CVGS_STORE=memory`).

- [x] 5.1 Start the suite (auth, firestore, storage) and run the built artifact against it
- [x] 5.2 `GET /me` — Firestore `ProfileStore` creates and returns a profile
- [x] 5.3 `GET /usage` — Firestore usage counter reads back
- [x] 5.4 `POST /intake/resume` both paths — Cloud Storage writes to the owner-scoped prefix `resumes/{uid}/{uuid}`
- [x] 5.5 `POST /runs` — the Firestore metering transaction reserves, and **releases** on failure (quota returned to 0 used); confirms the release path, not just the happy path
- [ ] 5.6 Full LLM run end to end — BLOCKED: the `ANTHROPIC_API_KEY` in `.env` returns 401 `authentication_error`. Everything up to the model boundary is verified; the model call itself is not.

## 6. Cost safety

- [x] 6.1 `main.ts`: `timeoutSeconds` 3600 -> 600. The instance bills for the whole time a request is in flight; the 60-minute ceiling meant a wedged stream could cost ~$1.50 of compute before being reaped. 600s is ~5x the 60-120s writer and still satisfies the `firebase-project` requirement ("at least 600 seconds").

## 7. Provisioning status (project `resume-graph-stack`)

- [x] 7.1 `.firebaserc`: `default`/`prod` -> `resume-graph-stack`, `dev` -> `demo-cvgs`
- [x] 7.2 Web app registered (`1:327764523111:web:de651b2a54cd132eb8fcc2`); SDK config written to `.env.production`
- [x] 7.3 `apps/api/.env.deploy` created with the Hosting origin
- [x] 7.4 Firestore security rules deployed to the project
- [ ] 7.5 BLOCKED - Blaze billing not enabled. Firestore database creation returns `403 This API method requires billing`. Cloud Functions v2 requires it too. Console-only, and a financial decision for the owner.
- [ ] 7.6 BLOCKED - `ANTHROPIC_API_KEY` secret not set; the key in `.env` returns 401. Needs `firebase functions:secrets:set` (interactive) with a funded key.
- [x] 7.7 Firestore db (exists) · storage.rules pending Storage init · **function deployed & ACTIVE** · Cloud Run invoker opened to allUsers · **hosting deployed** · Google sign-in enabled.

## DEPLOYED

- **SPA:** https://resume-graph-stack.web.app
- **API (Cloud Run direct URL):** https://api-vj3vuqcllq-uc.a.run.app  (the `cloudfunctions.net` alias 404s; use this one)
- Verified live: `/health` 200 · `/me` correctly 401s without a Firebase token (prod auth active) · CORS accepts the Hosting origin and rejects others · Storage bucket exists.

## 10. Durable follow-ups (not blocking, but should land)

- [ ] 10.1 Make the production API URL survive a plain `nx build web` — either strip the localhost line from `.env` (and drive local dev another way) or add a `web:build:production` configuration that sets the URL. Today it must be passed inline.
- [ ] 10.2 `firebase functions:artifacts:setpolicy` — no cleanup policy on the container repo; images will accumulate and bill slowly (Firebase warned on deploy).
- [ ] 10.3 Re-enable the Anthropic key (owner) — a real tailoring run 401s until then.
- [ ] 10.4 Deploy `storage.rules` once Storage is initialized (`firebase deploy --only storage`).
- [ ] 10.5 `pii-retention-deletion` (#13) before real users — no retention TTL / delete path today.

## 8. Blockers found only by attempting a real deploy

Four defects that no test could have caught — each surfaced one step further into
`firebase deploy` than the last.

- [x] 8.1 **Artifact had no entry point.** The pruned `dist/package.json` carries no `main`, so the CLI looked for `index.js` while esbuild emits `main.js` → "index.js does not exist, can't deploy". Packaging now sets `main`.
- [x] 8.2 **Artifact had no `node_modules`.** The CLI loads the artifact locally to discover exported functions, so `firebase-functions` must resolve from `dist/` → "Failed to find location of Firebase Functions SDK". A manifest alone is not enough. Packaging now runs `npm install --omit=dev` in `dist/` — and it must run there, because `nx build` wipes `dist` and takes `node_modules` with it.
- [x] 8.3 **Loading the module started a web server.** `main.ts` guarded its local `serve()` on `K_SERVICE`/`FUNCTION_TARGET`, neither of which is set during CLI discovery — so discovery bound a port and the deploy died with `EADDRINUSE` on the CLI's own admin port. Now guarded on `FUNCTIONS_CONTROL_API`, which the CLI sets during discovery (verified in the firebase-tools source). Note `require.main === module` does NOT work here: the Nx build emits a bootstrap shim, so the real entry module is never `require.main`.
- [x] 8.4 **`STRIPE_SECRET_KEY` was a hard deploy prerequisite.** A bound secret must exist with a version or the whole deploy fails, but Stripe billing is optional and `composition.ts` already falls back to `noopBilling`. Unbound; add it back when billing is enabled.
- [x] 8.5 **Cloud Build used the wrong package manager.** The Nx prune step emits `pnpm-lock.yaml`, and Cloud Build picks its package manager from whichever lockfile it finds — so it ran pnpm 10, which refuses to execute dependency build scripts and failed the build with `ERR_PNPM_IGNORED_BUILDS` (`@firebase/util`, `protobufjs`). The function deployed in `state: FAILED`. Packaging now installs with npm and deletes `pnpm-lock.yaml`, leaving `package-lock.json` as the only lockfile so the server build is npm-based and pinned.
- [x] 8.6 Runtime `nodejs20` → `nodejs22` (20 was deprecated 2026-04-30, decommissioned 2026-10-30)
- [x] 8.7 Inline `node -e` packaging command replaced with `apps/api/tools/package-artifact.mjs`
- [x] 8.8 **Storage bucket name mismatch.** `firebase.ts` calls `initializeApp()` with no `storageBucket`, so admin infers `<project>.appspot.com` — but this project (created after Oct 2024) uses `<project>.firebasestorage.app`. Resume uploads would write to a non-existent bucket. Pinned `CVGS_RESUME_BUCKET=resume-graph-stack.firebasestorage.app` in `.env.deploy`.
- [x] 8.9 **Web build loaded `.env` over `.env.production`.** The dev `.env` (`VITE_API_BASE_URL=http://localhost:3000`) shadowed the production URL in the bundle even though `.env.production`'s Firebase config loaded — so the deployed SPA would have called localhost. Built with the URL inline (`VITE_API_BASE_URL=… nx build web`), which Vite gives highest priority. **Needs a durable fix** — see task 10.
- [x] 8.10 **CORS rejected a trailing-dot origin.** The live SPA reached via `https://resume-graph-stack.web.app.` (trailing-dot FQDN, a valid way to hit the same site) sent that exact origin; the exact-string CORS match returned no `Access-Control-Allow-Origin`, so the POST `/intake/resume` preflight failed in the browser. Replaced the bare string origin with a matcher (`corsMatcher`) that accepts the configured origin with or without a trailing dot and reflects the request's exact origin. Regression test added.

## 9. Environment note

- [x] 6.1 `firebase-tools` 15.x requires JDK 21+. The default `java` on this machine is 17; JDK 22 is installed at `/Library/Java/JavaVirtualMachines/jdk-22.jdk`. The emulator needs `JAVA_HOME` pointed at it — worth putting in the README or the `emulate` script rather than rediscovering it.
