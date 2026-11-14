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

## 4. Checks

- [x] 4.1 `pnpm nx run-many -t test,typecheck,lint -p core agents api web`, `pnpm nx format:check`
