# job-applications-core — Design

## The record

```ts
// libs/core/src/lib/application.ts  (zod is the source; types are inferred)
ApplicationStage   = 'saved' | 'applied' | 'screening' | 'interviewing' | 'offer' | 'accepted'
                   | 'rejected' | 'withdrawn' | 'no_response'
PIPELINE_STAGES    = ['saved','applied','screening','interviewing','offer','accepted']
CLOSED_STAGES      = ['rejected','withdrawn','no_response']

WorkMode           = 'onsite' | 'hybrid' | 'remote'
EmploymentType     = 'full_time' | 'part_time' | 'contract' | 'internship' | 'temporary'
ApplicationSource  = 'job_board' | 'company_site' | 'referral' | 'recruiter' | 'network' | 'other'
PayPeriod          = 'year' | 'month' | 'hour'

Compensation = {
  currency: string            // ISO 4217, /^[A-Z]{3}$/
  period: PayPeriod
  posted_min?: number         // whole currency units, integer, 0..1e9
  posted_max?: number         // >= posted_min when both present
  asked?: number              // what the candidate asked for
  offer?: { base?: number; bonus?: number; sign_on?: number;
            equity?: string /* ≤200 */; benefits?: string /* ≤1000 */ }
  notes?: string              // ≤1000
}

StageEntry = { stage: ApplicationStage; at: string /* ISO instant */ }

Application = {
  id, owner_id,
  title: string               // 1..200, required
  company: string             // 1..200, required
  location?: string           // ≤200
  work_mode?: WorkMode
  employment_type?: EmploymentType
  posting_url?: string        // https only, ≤2048
  source?: ApplicationSource
  posting_text?: string       // ≤60_000, verbatim as pasted
  deadline?: string           // YYYY-MM-DD (a date, not an instant)
  interest?: 1 | 2 | 3 | 4 | 5
  tags: string[]              // ≤10, each 1..32
  compensation?: Compensation
  stage: ApplicationStage
  stage_history: StageEntry[] // newest last, capped at 50 (oldest dropped, first kept)
  applied_at?: string
  closed_at?: string
  archived_at?: string
  version: number             // incremented on every write
  created_at, updated_at
}
```

**Amounts are whole units, not minor units.** A salary is not a ledger: nobody types cents into an
asking figure, and integers avoid float formatting. Currency is per application — a candidate
applying in two countries is the normal case — and insights (#128) never sum across currencies.

**`stage_history` lives on the record, the activity log does not.** Insights need every
application's history in one listing read; a 50-entry cap bounds the document (a stage changes a
handful of times in a real application). The first entry is never dropped, so "time from saved to
applied" survives the cap. The activity log, which grows with notes, is its own collection and paged.

**`ApplicationSummary`** is the record minus `posting_text`, `compensation.notes`,
and `compensation.offer.benefits`. It keeps the figures — the board shows a salary
range — because a number is not prose; it drops every free-text field longer than a title.

## Stage changes are decided once

`applyStageChange(app, to, at, now)` in `libs/core` is pure and is the only way a stage moves:

- appends `{stage: to, at}` to `stage_history` (no-op if `to === app.stage`);
- entering `applied` (or any later pipeline stage) sets `applied_at` if absent — a candidate who
  drags a card from Saved to Interviewing has applied;
- entering a closed stage sets `closed_at`; leaving one clears it;
- `at` may be backdated (a candidate logging last week's rejection) but never in the future and
  never before `created_at`; absent, it is `now`.

The route calls it, the store persists it, and the activity entry is written in the **same
transaction** as the record, so the log and the history cannot disagree.

**No `source_detail`, no people.** A free-text "where did you hear about it" field fills with names
("Ana from the meetup"). `source` is an enum and stays one; a referral is recorded as `referral`,
not as who referred.

## Concurrency

Standard HTTP, so any client — the SPA today, a developer's integration under `developer-api-v1`
(#130) — handles it without a custom convention. Every response that carries an application sends
`ETag: "v<version>"` (and the body keeps `version` for clients that cannot read headers). `PATCH`
requires `If-Match`:

| Request                     | Response                                                      |
| --------------------------- | ------------------------------------------------------------- |
| no `If-Match`               | `428 { error: "precondition_required" }`                      |
| `If-Match` ≠ stored version | `412 { error: "version_conflict", version }` + current `ETag` |
| `If-Match` = stored version | `200` with the new `ETag`                                     |

The comparison happens inside the store's transaction (`ApplicationVersionConflictError`), so two
writers cannot both pass it. The error is in `EXPECTED_OUTCOMES` — a conflict is the system working.
`PUT /stage` and the note routes are idempotent by value and need no precondition: a drag racing an
edit to the title should not fail.

## Store

```ts
interface ApplicationStore {
  create(input: NewApplication): Promise<Application>;
  get(owner_id: string, id: string): Promise<Application | null>;
  listPage(owner_id: string, q: { archived: boolean; limit: number; cursor?: string })
    : Promise<{ items: ApplicationSummary[]; next_cursor?: string }>;
  update(owner_id: string, id: string, patch: ApplicationPatch, expectedVersion: number,
         activity?: NewActivity): Promise<Application>;
  countActive(owner_id: string): Promise<number>;
  listActivity(owner_id: string, id: string, page: { limit: number; cursor?: string })
    : Promise<{ items: ActivityEntry[]; next_cursor?: string }>;
  addNote / editNote / removeNote(...)
  remove(owner_id: string, id: string): Promise<boolean>;   // record + activity
  removeAllForOwner(owner_id: string): Promise<number>;
}
```

Firestore: `applications/{id}` and `application_activity/{entryId}`, both top-level with `owner_id`
like `runs` (a subcollection would hide its entries from the inventory test, which reads
collection names, and from a plain owner query). Indexes: `owner_id + archived + updated_at desc`; `application_activity`: `owner_id + application_id + at desc`.
`remove` deletes the activity entries before the record, so a crash midway leaves orphaned
entries at worst, which the account eraser (`application_activity` where `owner_id == uid`) still
finds — every entry carries `owner_id` for that reason.

## Limits

| Bound                    | Value | Why                                                     |
| ------------------------ | ----- | ------------------------------------------------------- |
| Applications per account | 2,000 | far above a real search; stops a script filling a store |
| Notes per application    | 500   | bounds one application's log                            |
| Note length              | 5,000 | a long call write-up, not a document                    |
| Listing page             | 200   | the board loads active applications in one or two pages |

The account cap counts non-archived applications with a Firestore count aggregation inside create;
it is a soft cap (two concurrent creates at 1,999 may both pass), which is acceptable for an abuse
bound and not worth a counter document.

## API

| Method & path                            | Body / query                                       | Returns                              |
| ---------------------------------------- | -------------------------------------------------- | ------------------------------------ |
| `GET /applications`                      | `archived`, `limit`, `cursor`                      | `{ items: Summary[], next_cursor? }` |
| `POST /applications`                     | `NewApplication` (stage optional, default `saved`) | `201 ApplicationView`                |
| `GET /applications/:id`                  |                                                    | `ApplicationView`                    |
| `PATCH /applications/:id`                | `ApplicationPatch` + `If-Match`                    | `ApplicationView` / `412` / `428`    |
| `PUT /applications/:id/stage`            | `{ stage, at? }`                                   | `ApplicationView`                    |
| `PUT /applications/:id/archive`          | `{ archived: boolean }`                            | `ApplicationSummary`                 |
| `DELETE /applications/:id`               |                                                    | `204`                                |
| `GET /applications/:id/activity`         | `limit`, `cursor`                                  | `{ items, next_cursor? }`            |
| `POST /applications/:id/notes`           | `{ text }`                                         | `201 ActivityEntry`                  |
| `PATCH /applications/:id/notes/:noteId`  | `{ text }`                                         | `ActivityEntry`                      |
| `DELETE /applications/:id/notes/:noteId` |                                                    | `204`                                |

Another owner's id is a `404`, indistinguishable from a missing one. A guest is refused by the
existing allowlist (`guest-access`) and the routes are not added to it. None of these routes is
billable, none renders, none extracts, so none is rate limited beyond the default.

## Observability and failures

Spans: `application.id`, `application.stage`, `application.from_stage`, counts. Never a title,
company, note, amount or URL. Every handled failure goes through `deps.reportFailure`; none of
these processes is retryable by the server, so no `FailureProcessSchema` entry is added.

## Deletion and export

`DATA_INVENTORY` gains `applications` (category `content`, basis `contract`, retention
`until_deleted`, `erase`) and `application_activity` (same). The eraser table must name both or
its test fails. `GET /me/export` gains `applications[]` with each activity log inlined.
