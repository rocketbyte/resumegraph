# api-route-hygiene

## Why

A review of `apps/api` found the same few lines written by hand across the routes, drifting apart as
they were copied:

- **Body validation** (read the JSON body, parse it with a schema, answer `400 invalid_request`) is
  written out about 25 times, with five local `invalid` helpers. Half of them return Zod's raw issues,
  half return `{ path, message }`, so one API answers a bad request in two shapes.
- **`logUsage`** (the per-node token log, the run's cost signal) is defined four times, in
  `runs.ts`, `cover-letters.ts`, `translation.ts` and `profile-sources.ts`.
- **`devDetail`** and the "is this a dev runtime" check are copied into `app.ts`, `runs.ts`,
  `cover-letters.ts` and the Anthropic adapter.
- **Returning an allowance** after a failed model call is reported in five places and not in two
  (`runs.ts` import, `profile-sources.ts` seed conflict), where a failed release turns a clear
  `502`/`409` into an unexplained `500`.
- **Uploads**: the 5 MB limit and the base64 decode are duplicated in `intake.ts` and
  `profile-sources.ts`.

And two breaches of the rule that every failure reaches Sentry:

- `POST /cover-letters` (from a posting) reads the career profile with `.catch(() => null)`: a
  database outage answers "you have no career profile", and nobody is told.
- The template configuration store logs an unreadable collection with `console.warn` only.

## What Changes

- `routes/http.ts`: `readBody(c, schema)` reads and checks the JSON body (a body that is not JSON
  fails the schema rather than throwing); `invalidRequest(c, error)` is the one shape, issues as `{ path, message }`. Every route
  uses it; the local helpers go.
- `usage-log.ts`: one `logUsage`. `runtime.ts`: one `isDevRuntime()` and `devDetail()`.
- `releaseReservation(deps, reservation, context)`: returns an allowance and reports a failed
  release; every refund uses it.
- `uploads.ts`: `MAX_UPLOAD_BYTES` and `decodeUpload()`.
- The cover letter's career-profile read is no longer swallowed: a failed read is a failure
  (reported by `onError`, answered `500` with a reference), not "no profile".
- The template configuration store no longer swallows an unreachable database: it rejects, and
  `GET /templates`, which already catches and reports a rejected read, reports it and still answers
  with the catalog. The port's comment in `libs/core` says so.

- `routes/runs.ts`, 1,250 lines holding the whole paid path, is split by concern under
  `routes/runs/` — shared helpers, documents started blank or imported, the tailoring routes, the
  writer stream, reads, and edits — registered on the same router in the same order.

- **Performance**: `POST /runs` no longer reads the career record when a resume was uploaded (it
  was read twice per run); `GET /runs/:id` and the application scans read in parallel; the
  library's document chips skip the archive; independent link and delete writes run in parallel.
- `notFound`, `taggedJson` and `ifMatchVersion` replace copied 404 and `ETag`/`If-Match` blocks;
  `RunsDeps` becomes `ApiDeps`, since every route takes it.
- A lint rule keeps `@sentry/*` and telemetry out of routes and adapters, replacing a source-text
  test the split made hollow; weak PayPal checkout tests assert the exact link.

No endpoint, status or success body changes. The only visible difference is the `issues` array of a
`400 invalid_request`, which now always lists `{ path, message }`. The web app and the extension do
not read it.

## Capabilities

### Modified Capabilities

- `api-protection`: a rejected request body is described one way.

## Impact

- `apps/api/src/routes/*`, `apps/api/src/app.ts`, `composition.ts`, `adapters/anthropic-llm.ts`,
  `adapters/firestore-template-config-store.ts`, the `TemplateConfigStore` comment in `libs/core`;
  new `routes/runs/*`, `routes/http.ts`, `usage-log.ts`, `runtime.ts`, `uploads.ts`, `metering/release.ts`.
- No adapter changes owner. No data model, retention or PII change: the issues list never held input
  values (Zod 4 does not echo them), and still does not.
