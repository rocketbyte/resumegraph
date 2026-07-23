## 1. Core (libs/core)

- [x] 1.1 `intake.ts`: `ResumeIntakeRequestSchema` (paste `{ resume_text }` or upload
      `{ content_type, filename?, data }` base64), `ResumeIntakeResponseSchema`
      (`{ resume_ref, resume_text }`), `JobIntakeRequestSchema`/`JobIntakeResponseSchema`;
      mark resume fields `@pii`; export from barrel
- [x] 1.2 `ports/resume-extractor.ts`: `ResumeExtractor` (`extractText(bytes, contentType)`);
      `UnsupportedMediaTypeError` domain error

## 2. Adapters (apps/api)

- [x] 2.1 `adapters/cloud-storage-file-store.ts`: `ResumeFileStore` over the Admin bucket
      (`put`/`get`/`delete`, TTL metadata for rendered artifacts)
- [x] 2.2 `adapters/resume-extractor.ts`: `text/plain` → UTF-8 decode; `application/pdf` →
      serverless PDF text extraction; unsupported → typed error
- [x] 2.3 `testing/in-memory-file-store.ts` + a fake extractor for offline tests

## 3. Routes + wiring (apps/api)

- [x] 3.1 `routes/intake.ts`: `POST /intake/resume` (store original owner-scoped, extract, return
      `{ resume_ref, resume_text }`); `POST /intake/job` (validate/return `job_text`)
- [x] 3.2 Wire `fileStore` + `extractor` into `RunsDeps`/`buildDeps`; mount `/intake`
- [x] 3.3 Enforce a max upload size at the boundary

## 4. Tests (apps/api)

- [x] 4.1 Paste → returns `resume_text` + `resume_ref`; original stored under owner key
- [x] 4.2 PDF upload → fake extractor produces text; `resume_ref` returned
- [x] 4.3 Unsupported content type → 4xx, nothing stored
- [x] 4.4 Job intake: valid returns normalized text; empty → 4xx
- [x] 4.5 Cross-user retrieval of a `resume_ref` is refused

## 5. Validate

- [x] 5.1 `nx run-many -t typecheck lint test build` green offline (no Storage emulator)
- [x] 5.2 `openspec validate resume-ingestion --strict` passes
