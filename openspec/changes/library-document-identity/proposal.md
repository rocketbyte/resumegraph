# library-document-identity

## Why

The library shows two kinds of document as one kind of card, and one of them has no name.

A résumé started from the blank page is a run with no posting behind it: no `target_role`, no job,
no match score. `DocumentCard` therefore titles it `'Untitled resume'` — and **that is its name
forever**, because `RunSummary` has no name field and `DocumentCardMenu` has no rename action. Make
three and the library shows three cards reading "Untitled resume", identical but for a date,
between twenty cards named after the jobs they were written for. The screen's own subtitle still
tells the candidate that "each one is written for a single job", which stopped being true when the
blank page shipped.

They are also **unfindable**. `Resumes.tsx` matches the `?q=` query against `target_role`, the one
field a from-scratch document does not have, so no search term reaches one.

`origin` already records which kind a document is (`896c4a2`), and nothing on the face of a card
reads it — it is consulted only to pick a fallback title. The fact is present and unsaid.

The blank page was built without a change, so `resume-library` still specifies a section that
"lists the user's saved **tailored** resumes". This closes that gap in the same pass rather than
leaving the spec describing a screen that no longer exists.

## What Changes

- **A document has a name.** `name` joins the run record: optional, user-authored, and the title
  the library shows when it is set. Absent, the displayed title falls back to what each origin
  already implies — `target_role` for a tailored document, `Untitled resume` for one from scratch —
  so every stored run and every older client keeps the title it has today.

- **A document started from scratch is named when it is minted.** The blank tile stores a dated
  default (`Resume — 11 Sep 2026`) instead of leaving a hole for the client to paper over. The
  one-press create is unchanged: nothing asks the candidate to name a document before they have
  seen it.

- **A document can be renamed**, from the library card's menu and from the editor's title, for
  both origins. A tailored résumé named after its posting is a good default and a poor permanent
  name once there are two applications to the same role.

- **The library filters by origin** — everything, tailored, or from scratch — replacing the
  All/Ready/In-progress control that stood there. Status is transient and every card already states
  its own; origin is permanent and is what a candidate actually browses by. The filter is reflected
  in the URL beside the search term, so a filtered library survives a reload, can be linked, and
  setting one does not discard the other.

- **Search matches the name**, so a from-scratch document is reachable by the same box that finds
  every other one.

- **The screen stops claiming every document was written for a job** — the header subtitle and the
  `resume-library` requirement text both.

## Capabilities

### New Capabilities

None. This is an identity and browsing change to a library that already exists.

### Modified Capabilities

- `resume-library`: the listing covers **both** origins, not tailored résumés only; entries carry a
  name and state their origin; the section filters by origin and by status independently, and
  search matches the name.
- `runs-api`: `RunSummary` and `RunView` carry `name`; a run's name can be changed through the API;
  a blank run is minted with a default name.

## Impact

- **Code.** `libs/core`: `RunSummarySchema`, `RunViewSchema`, `DocumentNameSchema`, the
  `run-summary` projection and its key-set guard. `apps/api`: the blank-run mint, a rename route,
  the `RunStore` write behind it. `apps/web`: `DocumentCard`, `DocumentCardMenu`, `Resumes`,
  the editor title, `api.ts`.
- **Ports and adapters.** None added. Renaming is a field write through the existing Firestore
  `RunStore`; no port gains a method it did not have.
- **Cost.** Zero LLM spend. Naming is typing and filtering is client-side over summaries already
  loaded. A model-suggested title was considered and is a non-goal below: it would make pressing
  New a billable call.
- **PII.** A name is **user-authored free text**, so it is personal data by default and is the first
  free-text field a listing has ever carried. That is a deliberate widening, and it is bounded:
  the listing still returns no resume text and no interview answers, so the summary-only guarantee
  in `resume-library` holds unchanged; the name is length-capped; it is deleted with the run it
  belongs to, by the same delete path and the same retention window, and is carried by the account
  export owned by `pii-retention-deletion` (#28). It **never reaches observability** — not as a
  span attribute, not in an error report — under the standing rule that attributes are scalars and
  the uid is the only identifier that leaves the runtime. The key-set assertion in
  `run-summary.spec.ts` is updated deliberately, not relaxed: it exists to make exactly this
  decision visible.

## Non-goals

- **Splitting the library into two nav destinations.** Tailored and from-scratch are the same
  object — same detail page, same menu, same export, same cover-letter action — so two sections
  would make a candidate remember where they filed something, leave one section empty on most
  accounts, and displace the blank tile from the fixed first position `NewDocumentCard` argues for.
- **Folders, tags, or collections.** Naming and one filter are what the reported confusion needs;
  a filing system is a larger change and should be proposed on its own evidence.
- **Server-side search or pagination.** The listing is owner-scoped and summary-only, and filtering
  stays client-side over what is already loaded.
- **A model-generated name.** Pressing New costs no allowance today, and a title is not worth
  making it billable.
- **Renaming the underlying job or posting.** The name titles the document; `job.title` keeps
  describing the posting.
