## 1. Dependencies

- [x] 1.1 Add `firebase-admin` + `firebase-functions` to `apps/api`; add `firebase-tools` at the
      workspace root (dev)

## 2. Admin SDK init (apps/api)

- [x] 2.1 `apps/api/src/firebase.ts`: lazy singleton `getFirebaseApp()` calling `initializeApp()`
      once; auto-targets emulators via env, runtime service account otherwise
- [x] 2.2 Export injectable accessors `getDb()`, `getAuthAdmin()`, `getBucket()`
- [x] 2.3 Confirm no `firebase-admin`/`firebase-functions` import leaks into `libs/core` or
      `libs/agents` (boundary lint)

## 3. Functions v2 entry (apps/api)

- [x] 3.1 `apps/api/src/main.ts` (the emitted `main.js` deploy entry): export `api =
      onRequest({ timeoutSeconds: 3600, memory, region, concurrency }, getRequestListener(app.fetch))`
- [x] 3.2 `app.ts` holds the single `app`; `main.ts` also runs the standalone `serve`, guarded
      off under the Functions runtime (`K_SERVICE`) and tests (`VITEST`)
- [x] 3.3 Point the api functions codebase (`firebase.json`) at the `apps/api/dist` artifact

## 4. Firebase config + rules

- [x] 4.1 `firebase.json`: Hosting → `apps/web` build dir; Functions codebase → `apps/api`;
      emulators block (auth, firestore, storage, functions, ui); rewrites that do NOT proxy the
      streaming path
- [x] 4.2 `.firebaserc`: `dev` alias → `demo-cvgs`
- [x] 4.3 `firestore.rules` + `firestore.indexes.json`: default deny, `isOwner(uid)` helper
- [x] 4.4 `storage.rules`: default deny, owner-scoped helper
- [x] 4.5 Git-ignore emulator artifacts (`.firebase/`, `*-debug.log`, exported data)

## 5. Dev workflow

- [x] 5.1 Add root scripts / nx target to start the emulator suite and to reset its state
- [x] 5.2 Document the emulator workflow (start, env, reset) in `apps/api/README.md`

## 6. Tests

- [x] 6.1 Unit test the functions entry: `api` is defined and the wrapped app answers
      `GET /health` (no live Firebase)
- [x] 6.2 Assert accessors are a singleton (init called once) with a stubbed `initializeApp`
- [x] 6.3 Boundary test: `libs/core`/`libs/agents` do not import firebase packages

## 7. Validate

- [x] 7.1 `nx run-many -t typecheck lint test build` green without the emulator running
- [x] 7.2 `openspec validate firebase-platform --strict` passes
