# Proposal: resume-ingestion

## Why

The engine takes `resume_text` + `job_text` as strings, but the product lets a candidate
**upload** a resume (including a PDF) or paste it, and capture the job description. This change
adds the intake seam: store the original upload in Cloud Storage (the PII boundary), extract
text for the pipeline, and normalize the job text — so `web-tailoring-flow` (#10) has a real
upload path feeding `POST /runs`.

## What Changes

- **ADD** capability `resume-intake`: `POST /intake/resume` accepts pasted text or an uploaded
  file (`text/plain`, `application/pdf`) as base64; stores the **original bytes** in Cloud
  Storage under an owner-scoped key; extracts text (passthrough for text, a `ResumeExtractor`
  for PDF); returns `{ resume_ref, resume_text }`. Implements the `ResumeFileStore` port (Cloud
  Storage adapter) — this change owns that adapter.
- **ADD** capability `job-intake`: `POST /intake/job` validates and normalizes the job
  description text, returning `{ job_text }`. (No URL fetching in the MVP.)
- Adds a `ResumeExtractor` port (core) with a PDF + text adapter in `apps/api`.

## Impact

- **Owner:** `resume-intake`, `job-intake` capabilities; the `ResumeFileStore` Cloud Storage
  adapter (per the ROADMAP ownership table) and the new `ResumeExtractor` port.
- **Cost:** no LLM calls for text; PDF text extraction is local (no model). Storing originals is
  cheap object storage.
- **PII:** resume bytes and extracted text are personal data. Originals are stored **owner-scoped
  and private** (Storage rules default-deny; server access via Admin SDK). The stored original
  and its `resume_ref` are the retention/delete target for `pii-retention-deletion` (#11). This
  change states its retention impact: originals persist until the user deletes them or retention
  runs.

## Non-goals

- No URL/job-board scraping. No OCR of scanned image PDFs beyond the extractor's text layer. No
  changes to `POST /runs` (the client passes the returned `resume_text`/`job_text`); linking a
  run to a `resume_ref` for deletion is handled in #11.
