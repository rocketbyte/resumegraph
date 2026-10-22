# job-applications-core

## Why

The product ends at the document. A candidate tailors a resume for a job, maybe writes a letter, and
then leaves to track the application somewhere else: a spreadsheet, a notes app, a board on another
site. Everything that happens after "send" — which stage the application is in, what salary was
asked for, when the recruiter last answered, what was said in the call — lives outside, so the
product can never connect the work it did (eleven tailored resumes) to what came of it.

The sidebar has carried that gap since the shell was built: "The reference also shows Templates and
Job Tracker; neither is built (… Job Tracker is unplanned)". This change plans it, starting where
`global-resume-surface` (#40) taught the project to start — but unlike #39, the record and its
first visible surface ship back to back (#122 then #124), so the store is exercised by a screen
straight away.

There is no model in any of this. A tracker is a record the candidate keeps; it is the cheapest
feature the product can offer and the one that brings a candidate back between applications.

## What Changes

- **An application becomes a thing in the domain.** `libs/core` gains `application.ts`: the
  `Application` record (role, company, location, work mode, employment type, posting link and
  source, the posting text as pasted, deadline, interest, tags), its **stage** and stage history,
  and its **compensation** (currency and period; the posted range; the amount the candidate asked
  for; the offer, once there is one).
- **A fixed pipeline of stages.** `saved → applied → screening → interviewing → offer → accepted`,
  and three ways to close: `rejected`, `withdrawn`, `no_response`. Any stage may move to any other —
  people correct mistakes — and the server, not the client, stamps `applied_at`, `closed_at` and the
  history entry, so the dates insights are computed from (#128) are never client-asserted.
- **An activity log per application.** Every stage change is recorded; the candidate can add, edit
  and delete notes. Later changes add their own event kinds (documents linked, interviews
  scheduled). The log is paged, never embedded in the application.
- **An `ApplicationStore` port** in `libs/core` and its Firestore adapter in `apps/api`
  (`applications/{id}`, `application_activity/{entryId}`).
- **An owner-scoped API.** `GET/POST /applications`, `GET/PATCH/DELETE /applications/:id`,
  `PUT /applications/:id/stage`, `PUT /applications/:id/archive`, `GET /applications/:id/activity`,
  `POST /applications/:id/notes`, `PATCH|DELETE /applications/:id/notes/:noteId`. Edits carry the
  version they were made against in `If-Match` (the response's `ETag`); a stale edit is a `412`,
  never a silent overwrite.
- **Declared before stored.** `applications` and its activity join `DATA_INVENTORY`, the account
  deletion erasers and `GET /me/export`.

## Capabilities

### New Capabilities

- `job-applications`: the application record, its stages and compensation, its activity log, and
  the owner-scoped API over them.

### Modified Capabilities

None. The account-deletion and export behaviour already require every inventoried store to be
erased and exported; this change adds a store, which those requirements then cover.

## Impact

- `libs/core`: `application.ts` (schemas, stage rules, `applyStageChange`), `ports/application-store.ts`,
  request/response schemas in `applications-contract.ts`, `DATA_INVENTORY` entries.
- `apps/api`: `adapters/firestore-application-store.ts` (**owner of the `ApplicationStore`
  adapter**), `routes/applications.ts`, the eraser and the export section, `firestore.indexes.json`.
  `firestore.rules` stays default-deny — the browser reads through the API, as with `career_profiles`.
- `apps/web`: the client methods only (`api.ts`); the surface is #124.
- **Free on every plan.** No route here draws on an allowance or checks a plan; the Free plan gets
  the whole tracker. It is the reason to come back between paid tailorings, so gating it would
  defeat it.
- **Personal data — minimised by design.** The record is about the job: role, company, stage,
  dates, the posting, and the salary _for the role_ (posted range, the candidate's ask, the offer).
  There is no field for a person. Notes are the candidate's own words; the composer's hint asks them
  to keep names and contact details out. Retention: **until deleted** by the candidate; deleting an application deletes its
  activity; account deletion erases both; both are in the data export. Listings are summary-only —
  no posting text, no notes. Spans record ids, stage enums and counts, never a title, company, note
  or amount.
- **Zero LLM spend.** No route here calls a model.

## Non-goals

- Any screen. The board, list and detail page are `application-tracker` (#124).
- Linking resumes and letters (#125), interviews (#126), reminders (#127).
- **Any record of people.** No contacts, recruiters, interviewers or referrers — no names, emails,
  phone numbers or profile links. The tracker records the job and the candidate's own progress, not
  the people involved. The schemas give no field for a person, so none is collected.
- Uploading or storing files. The documents of an application are the resumes and cover letters the
  product generated, linked by id (#125). The only upload the product accepts remains the existing
  one — an existing resume, read to create a new document.
- Custom stages or per-user pipelines. One pipeline keeps insights comparable and the board
  learnable; custom stages can come later as a `MODIFIED` delta if candidates ask.
- Fetching or scraping a posting from its URL. The URL is stored and linked to, never fetched — that
  is an SSRF surface and a terms-of-service question for every job board.
- Guest access. A guest's data is erased after 7 days (#117); a tracker that forgets is worse than
  none. Guests are refused and asked to sign up.
- Sharing an application with anyone.
