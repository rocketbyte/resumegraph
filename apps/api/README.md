# @cvgs/api

The Hono API for cv-graph-stack, deployed as **one** Cloud Functions v2 HTTPS
function (`index.ts` → `api`). The whole LangGraph pipeline runs in-process behind
these routes (added by `runs-api`). One `app` definition (`app.ts`) is served three
ways: local `serve`, the Firebase emulator, and the deployed function.

## Local development

```bash
# Standalone Hono server (no Firebase), fastest inner loop:
pnpm nx serve api            # -> http://localhost:3000/health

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

## Streaming note

The 60–120s writer streams over SSE. The SPA calls that endpoint on this function's
**direct URL** (`VITE_API_BASE_URL`), never through a Firebase Hosting rewrite —
Hosting caps proxied requests at 60s. `firebase.json` deliberately has no rewrite
proxying the API through Hosting.
