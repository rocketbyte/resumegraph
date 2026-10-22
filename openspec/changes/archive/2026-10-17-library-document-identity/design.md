# library-document-identity — Design

## Context

`/resumes` renders one grid from one listing. Every card is drawn by `DocumentCard` from a
`RunSummary`, and the summary carries no name: the title is `run.target_role ?? (origin ===
'scratch' ? 'Untitled resume' : 'Tailored resume')`. `RunStore.update` already exists, so a
writable field costs no port change; `PUT /runs/:id/presentation` (`runs.ts:576`) is the precedent
for writing one part of a run from the client.

The screen has one filter today — a `SegmentedControl` over All/Ready/In progress, held in
`useState` — beside a `?q=` search read from the URL. So the screen's filter state is already split
across two mechanisms.

Constraints that bind this change: `libs/core` stays framework-free and Zod-typed; the listing is
summary-only (`resume-library`); span attributes are bounded scalars and carry no payloads
(`sentry-observability`); resume text and answers are PII by default.

## Goals / Non-Goals

**Goals:**

- A document has a title that distinguishes it from its neighbours and that the candidate controls.
- A document's title, rather than a badge, tells one kind of document from the other.
- Origin is filterable, and the filtered view is linkable and survives a reload.
- Every existing run and every older client keeps working, with no migration write.

**Non-Goals:**

- Folders, tags, or collections; a second nav destination; server-side search or pagination.
- Changing what a name means for export. Download filenames keep coming from the candidate's own
  name in `resumeFileName`; the document name never reaches a filename, so this change introduces
  no path-traversal or header-injection surface that did not exist.
- Touching `updated_at` or what the card's meta line shows.

## Decisions

### 1. `name` overrides a derived title; it does not replace one

`name` is optional on the record and on both projections. The title a surface shows is
`name ?? derived(origin, target_role, created_at)`.

_Why:_ every stored run keeps the title it has today with no backfill, and a client that predates
the field renders exactly as it does now. A tailored run also keeps tracking its posting — rename
it and `target_role` still describes the job, because the name sits on top rather than overwriting.

_Alternative rejected:_ backfill a name onto every existing run. It is a write across the whole
collection to store what is already derivable, and it freezes a role into a name at migration time.

### 2. The derived default for a from-scratch document carries its date, and is derived on the client

`Resume — 11 Sep 2026`, formatted from `created_at` in the viewer's locale.

_Why on the client:_ a server-minted string would freeze the server's locale and timezone into
stored data, which a Spanish locale (`marketing-spanish-locale`) then cannot translate. Deriving it
where it is displayed keeps one formatting rule for the whole app.

_Trade-off accepted:_ the card's meta line already shows the same date, so a defaulted card says it
twice. The title is what appears in search, in the editor header and in the aria-label, where no
meta line stands beside it, so the title has to stand alone; the duplication is on one surface out
of four. Dropping the date from the title instead would put three identical "Untitled resume" cards
back in the grid, which is the defect this change exists to remove.

### 3. Rename is `PUT /runs/:id/name`, not `PATCH /runs/:id`

_Why:_ it mirrors `PUT /runs/:id/presentation` — a named sub-resource the client owns — and keeps
the run record's pipeline-owned fields unreachable from the browser. A general `PATCH` over a
record otherwise written only by the pipeline invites a client to write `status` or `gap_report`,
and the route would then need a field allowlist to be the same thing this route is by construction.

`DocumentNameSchema`: trimmed, 1–80 characters, no control characters. An empty string clears the
name and returns the surface to its derived title, so a rename is undoable without a second verb.

**Found while building:** clearing costs one adapter rule that the port cannot express. `RunStore.update`
takes a `Partial<RunRecord>`, and Firestore refuses `undefined` as a value rather than reading it as
absence — the rule `create` already spreads around — while `merge: true` has no way to say "this
field should stop existing". So a key that is **present and undefined** in a patch now means field
delete (`FieldValue.delete()`), and a key that is absent still means "not mentioned". `Partial<T>`
cannot separate those in the type system; `in` separates them at runtime, which is where it matters.
The in-memory store does the same, so a test cannot pass on a key that production would drop. No
port method was added, and no existing caller passes an explicitly undefined key. The alternative —
storing `''` — leaves a name that is present and blank, and makes every surface decide for itself
whether that counts as named.
The cap is because the title renders in a fixed card, an editor header, and a screen-reader label.

### 4. One control: origin replaces status

The `SegmentedControl` becomes All / Tailored / Blank, and the status filter goes.

The stored value stays `scratch` — the domain's word, what `?origin=` carries, and what an already
saved link contains. Only the label reads "Blank", after the `Blank resume` tile that makes one.
"Original" was considered and rejected: the score badge on these same cards reads "38% original",
where original means the resume the candidate UPLOADED before tailoring, so the word is taken and
taken for nearly the opposite thing.

_Why:_ origin is permanent and is the axis a candidate browses by; status is transient, and every
card already states its own on its face. A library is opened to find a document, not to audit which
runs are mid-pipeline.

_Tried and removed:_ origin as the pills with status demoted to a compact select beside them. It
reasoned from orthogonality — "in progress" and "from scratch" are separately true, so one control
cannot express both — and that reasoning was sound about the data and wrong about the screen. Built,
the second control ran past the edge of the viewport and bought a combination nobody had asked for.
One question asked well beat two asked completely.

_Consequence:_ a document mid-interview is found by looking or by searching rather than by
filtering. Acceptable: such a run is rare, short-lived, and already labelled on its card.

### 5. Filter state lives in the URL

`?origin=&q=`, read through the `useSearchParams` the screen already uses for `q`.

_Why:_ the screen currently keeps `q` in the URL and the filter in `useState`, so a reload restores
half the view. One mechanism makes a filtered library linkable and survivable, and costs nothing —
the values are two short enums.

Unknown or absent values fall back to `all`, so a hand-typed URL degrades to the full library.
Writing one key preserves the other, so pressing a filter never discards a search term.

### 6. Search matches the displayed title

The query is matched against `name ?? derived(...)` and against `target_role`.

_Why:_ matching the raw field only would leave a from-scratch document unfindable exactly as it is
today, and a candidate searching for what they can see on the card is searching the title.

### 7. The name is PII, and is fenced where PII is fenced

It is returned in listings (the list cannot show a title it is not given), owner-scoped like every
other run field, deleted with the run by the existing delete path, and carried by the account
export owned by `pii-retention-deletion`. It is **never** a span attribute, never in an error
report, and the rename route records no payload — the standing observability rule, applied to the
first free-text field a summary has carried.

## Risks / Trade-offs

- **A listing now carries free text where it carried only ids, enums and numbers.** → The
  summary-only guarantee is about resume text and interview answers, and both stay out. The key-set
  assertion in `run-summary.spec.ts` fails on the new field by design; updating it is the moment the
  decision is recorded, not a formality to relax.
- **A candidate can paste anything into a name, including more personal data than the card needs.**
  → It is their own record, owner-scoped, under the same retention and delete path as the resume it
  titles. The cap bounds it; nothing forwards it off the runtime.
- **Dropping the status filter removes something the screen had.** → It was unspecified and
  unrequested; status is on every card, and the row it shared could not hold two controls at
  viewport width. If auditing by status turns out to be wanted, it comes back as its own proposal
  with evidence, not as a second control wedged into this row.
- **No badge means a from-scratch document is told apart by its TITLE alone.** → Which is what a
  title is for. A `From scratch` badge was built and removed: in the card's footer beside the
  status it wrapped onto two lines, and it repeated what the dated title already said. Two
  documents started on the same day still share a title — the answer to that is to name one, which
  is what this change makes possible.
- **A renamed tailored resume can drift from the job it was written for.** → `target_role` and
  `job` are unchanged and still describe the posting; the saved-resume screen keeps showing them, so
  the posting is one press away from any name the candidate chose.
- **Old clients show old titles for renamed documents.** → Accepted: the field is additive and
  absent-tolerant in both directions, and the web app ships with the API.

## Migration Plan

No data migration. The field is additive and optional; `toRunSummary` passes it through when
present. Deploy order is API before web, so the browser never renames against a server without the
route; the web changes degrade to derived titles until it lands.

Rollback is removing the route and the UI: stored names become inert, and every surface falls back
to the title it derives today.

## Open Questions

- Should renaming be reachable from the saved-resume screen as well as the card menu and the editor
  header? Deferred: the two surfaces here cover creation and browsing, which is where the confusion
  was reported.
