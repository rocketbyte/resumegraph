# runs-api

## ADDED Requirements

### Requirement: Listing reads summaries, not documents

A run SHALL store its own summary, kept current by the run store on create and update. Listing an owner's runs SHALL read only the stored summaries. A run without one SHALL be summarized from the full record and backfilled when first listed.

#### Scenario: A listing does not read résumé text

- **WHEN** an owner's runs are listed
- **THEN** the store reads only each run's `summary` field

#### Scenario: A run written before summaries existed

- **WHEN** a run with no `summary` is listed
- **THEN** it appears with the same summary as before, and its summary is written for next time

### Requirement: Runs can be listed a page at a time

`GET /runs` SHALL accept `limit` (1–100) and `cursor`. With `limit` it SHALL answer `{ items, next_cursor }`, newest first, where `next_cursor` is absent on the last page. Without `limit` it SHALL answer the full array, as before.

#### Scenario: Paging through three runs two at a time

- **WHEN** an owner with three runs requests `?limit=2`, then the returned cursor
- **THEN** the first page holds the two newest with a cursor, and the second holds the oldest with none
