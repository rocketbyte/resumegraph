## 1. Shared helpers

- [x] 1.1 `routes/http.ts`: `readBody`, `invalidRequest`; routes migrated, local helpers removed
- [x] 1.2 `usage-log.ts` (`logUsage`), `runtime.ts` (`isDevRuntime`, `devDetail`)
- [x] 1.3 `metering/release.ts` (`releaseReservation`); every refund uses it
- [x] 1.4 `uploads.ts` (`MAX_UPLOAD_BYTES`, `decodeUpload`)

## 2. Failures reach Sentry

- [x] 2.1 Cover letter career-profile read no longer swallowed
- [x] 2.2 Template configuration store rejects when unreachable; `GET /templates` reports it
- [x] 2.3 One regression test: a failed career-profile read is a `500`, not `no_career_profile`

## 3. Split the runs routes

- [x] 3.1 `routes/runs.ts` (1,250 lines) becomes an entry that registers `routes/runs/`:
      `context.ts` (shared helpers), `start.ts` (blank, import), `tailor.ts` (analyze, `POST /runs`,
      retry, answers), `write.ts` (the writer stream, record enrichment), `read.ts`, `edit.ts`
- [x] 3.2 Same router, same registration order, every handler moved unchanged (checked line by line)

## 4. Performance

- [x] 4.1 `POST /runs` reads the career record only when it is the resume source
- [x] 4.2 `GET /runs/:id` reads open questions and the failure record in parallel
- [x] 4.3 Application scans (active, archived) in parallel; the document chips read active only
- [x] 4.4 Linking, unlinking and run deletion's independent writes in parallel

## 5. Boilerplate

- [x] 5.1 `notFound`, `taggedJson`, `ifMatchVersion` in `routes/http.ts`
- [x] 5.2 `RunsDeps` renamed `ApiDeps`

## 6. Tests

- [x] 6.1 Lint rule: routes and adapters never import `@sentry/*` or telemetry; the hollow
      source-text test it replaces is removed
- [x] 6.2 PayPal checkout tests assert the exact link (a `self` link present); duplicates removed

## 7. Checks

- [x] 7.1 `pnpm nx run-many -t test,typecheck,lint -p core agents api web`, `pnpm nx format:check`
