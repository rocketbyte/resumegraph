# global-resume-sync

## Why

The global resume (the career record) and the resumes written from it drifted apart in both
directions.

**Adding a resume to the global resume lost what the person put in it.**

1. **The wrong version was read.** The route read the writer's draft (`run.result`), not the
   resume as its owner sees it. Every editor change was ignored: an email typed in, a language,
   an achievement, a custom section.
2. **The merge only merged part of the resume.** It combined experience, skills, education and
   certifications, and silently kept the record's own value for everything else: name,
   contact, links, headline, summary, achievements, courses, passions, languages, custom
   sections and section headings. A location on a matched role was never filled either.

**Writing a resume from the global resume lost what the record holds.**

3. **The writer only sees text.** The record reaches the writer as rendered text, which omits
   the phone, links and the candidate-only sections.
4. **The writer can't hold candidate-only sections.** Its output schema deliberately excludes
   them, so it can never produce them, even when they are the person's own and already on file.

## What Changes

- **Adding a run reads the resume as shown.**
  - `shownResume(result, presentation)` applies the owner's edits.
  - `finishedResume` then keeps only finished entries, so a half-typed draft is not added.
- **The merge covers every field.**
  - A detail only the incoming resume states is **added**: email, phone, location, a missing
    headline or summary, a matched role's missing location, and a renamed section heading.
  - Lists are **combined** without duplicates, under normalised keys: links (by address),
    achievements, courses and passions (by title), languages (by name), and custom sections
    (by heading, entries by title). Ids are never reused.
  - A person detail both sides state **differently** (name, email, phone, location) is a
    **conflict**, scoped to `profile`. The person resolves it in the existing review, and the
    record's value stands until they do.
  - The merge still copies strings and composes none.
- **The review counts new details** (`summary.new_details`), so a resume that only adds an email
  does not look like it adds nothing. The new conflict fields have labels in EN and ES.
- **A resume written from the global resume keeps what the writer can't express.**
  - A run created with no document is marked `resume_source: 'career_profile'`.
  - After the writer, `carryFromRecord` fills the contact details and links the writer left
    out, from the record.
  - It seeds the candidate-only sections and renamed headings as the editor's own additions
    (`append`, `section` and `set` edits). They show on the page, in the preview and in the
    export, and stay editable and removable.
  - Seeding only happens when the document has no presentation yet.
  - Tailored content (summary, headline, skills, experience, education) stays as the writer
    wrote it.

## Non-goals

- **Two-way live sync.** Adding stays an explicit action with a review, so nothing edits the
  record behind the person's back.
- **Overwriting a present value without asking**, including "the newer document wins". That
  heuristic is exactly what the merge refuses.
- **Sending the candidate-only sections to the model.** They are carried deterministically after
  the writer, never as prompt text, so they cost no tokens and cannot be rewritten.

## Impact

- **Capabilities.** Adds requirements to `profile-ingestion` (a complete merge, merging the
  shown resume, detail conflicts) and to `runs-api` (keeping the record on write).
- **Code.**
  - `libs/core`: `merge.ts`, the new `finished-resume.ts` and `from-record.ts`, the run port's
    `resume_source`, and `MergeSummary.new_details`.
  - `apps/api`: the source route and the rewrite.
  - `apps/web`: the merge review.
- **Cost.** **Zero LLM spend.** Everything added is deterministic.
- **PII.** No new data. The record already holds these fields, and they are moved between the
  owner's own documents. Retention and deletion are unchanged: the run and the record are
  already erased by account deletion (#28).
