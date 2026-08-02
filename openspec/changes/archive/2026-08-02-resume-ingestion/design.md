## Context

`ResumeFileStore` (put/get/delete + TTL) is defined in `libs/core` but unimplemented. This
change implements it over Cloud Storage and adds the intake endpoints. Everything stays
offline-testable: the file store and the text extractor are injected, so tests use an in-memory
store and a fake extractor — no Storage emulator or PDF fixtures required for the test graph.

## Goals / Non-Goals

**Goals:**

- Accept pasted text or an uploaded file; store the original bytes owner-scoped and private.
- Extract text (passthrough for `text/plain`; a `ResumeExtractor` for `application/pdf`).
- Normalize/validate job text.
- Injected `ResumeFileStore` + `ResumeExtractor` so the flow tests offline.

**Non-Goals:**

- No URL scraping, no OCR of image-only PDFs, no `POST /runs` changes.

## Decisions

- **Owner-scoped storage key `resumes/{uid}/{id}`.** The Cloud Storage adapter writes the
  original bytes there via the Admin SDK bucket; the returned `resume_ref` is that key. Storage
  rules stay default-deny (clients never read blobs directly — the server mediates).
- **`ResumeExtractor` port.** `extractText(bytes, contentType)`: `text/plain` decodes UTF-8;
  `application/pdf` uses a serverless-friendly PDF text extractor. Injected, so tests fake it and
  don't ship a PDF fixture through the offline graph. Unsupported types → a typed error.
- **Base64 transport.** Uploads arrive as base64 in JSON (`{ content_type, filename?, data }`),
  keeping the API JSON-only and easy for the SPA; the server decodes to bytes before storing.
- **Intake returns text, not just a ref.** `web-tailoring-flow` submits the returned
  `resume_text`/`job_text` to `POST /runs` (unchanged). The `resume_ref` ties the run's source to
  a stored original for deletion in #11.
- **Retention posture stated now.** Originals persist until the user deletes them; the delete
  path + TTL sweep are #11. Rendered artifacts (later) get a TTL via the same `ResumeFileStore`.

## Risks / Trade-offs

- [PDF extraction quality varies] → text-layer extraction only; image-only PDFs yield little
  text, surfaced to the user as "paste your resume instead". No OCR in MVP.
- [Large uploads] → cap the accepted size at the intake boundary; base64 in JSON is fine for
  resume-sized files.
- [Storing PII] → private, owner-scoped, Admin-mediated; retention/delete is designed in (#11),
  not retrofitted.

## Migration Plan

Additive: new `ResumeExtractor` port, Cloud Storage `ResumeFileStore` adapter, intake routes.
No data migration. Rollback = remove the routes/adapters; nothing else depends on them yet.

## Open Questions

- Exact PDF extractor library and the max upload size — pick during implementation; both are
  swappable behind the port and a boundary check.
