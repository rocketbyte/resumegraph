# application-tracker

## Why

`job-applications-core` (#122) stores applications and nothing shows them. This change is the
surface: a place in the sidebar, a board a candidate can scan in one glance, a list for when the
board gets long, and a page per application that later changes fill with documents,
interviews and reminders.

It is also where the sidebar is reorganised. The rail today is one action and two groups —
Workspace (Documents, Cover letters, Assessments "Soon") and Career (Career profile). A tracker is
not a fourth thing of the Workspace kind: documents are things the candidate _makes_, applications
are the _search_ those documents serve. Putting Applications in the Workspace list would bury the
frame under its inputs.

## What Changes

- **A "Job search" group in the sidebar**, between the Tailor action and Workspace, opening with
  **Applications**. Calendar (#126) joins the group when they are built — never
  before (`app-shell`: no entry leads nowhere).
- **`/applications`, two views of the same applications**, held in the address (`?view=board|list`)
  and remembered per device:
  - **Board** — one column per pipeline stage (Saved, Applied, Screening, Interviewing, Offer,
    Accepted) and one **Closed** column, collapsed by default, holding rejected, withdrawn and
    no-response cards with their reason on the card. Cards move between columns by drag **and** by
    keyboard **and** by a "Move to…" menu item; each move is announced.
  - **List** — a sortable table (role and company, stage, applied, salary, last activity), with a
    stage filter, for the candidate with sixty applications.
  - **Search** (`?q=`) over role, company and tags, and an **Archived** view (`?archived=1`), both
    in the address beside the view.
- **Adding an application asks for two things**: role and company. Stage (default Saved), posting
  link, location and work mode are offered; salary and source sit behind "More details". The
  candidate lands on the new application's page.
- **`/applications/:id`, the application's page.** A header with the role, company, location and a
  **stage control** — the six pipeline stages as a stepper, and "Close as…" for the three closed
  stages; tabs held in the address (`?tab=`): **Overview** (key facts, compensation, the stage
  history), **Notes** (the activity log with a composer), **Posting** (the pasted posting reflowed
  into paragraphs and bullets, with the original link). Later changes add **Documents**,
  an **Interviews** tab. On wide screens an **At a glance** rail sits beside the tabs.
- **Edits are optimistic and honest.** A drag moves the card at once and moves it back, with a
  toast, if the server refuses; a conflict (#122's `412`) reloads the application and says so.
- **On every plan, said so.** The plan catalog's `includes` gains "Job search tracker" on every plan,
  Free included, once this ships — the catalog may only list what exists. The Free plan's card is
  where a new visitor learns the tracker costs nothing.
- **English and Spanish** strings for everything above.

## Capabilities

### New Capabilities

- `application-tracker`: the Applications section — board, list, search, archive, creating an
  application, and the application page.

### Modified Capabilities

- `app-shell`: the sidebar gains a Job search group, and routing knows the Applications section.

## Impact

- `apps/web`: `routes/Applications.tsx`, `routes/Application.tsx`, `features/applications/`
  (board, list, card, stage control, create dialog, edit dialog, notes, posting), `Sidebar.tsx`,
  the router, `en.json`/`es.json`.
- One new dependency: `@dnd-kit/core` 6.3.1 + `@dnd-kit/utilities` (exact versions), for drag with a
  keyboard sensor and screen-reader announcements built in. Chosen over `@dnd-kit/react` (pre-1.0),
  `@hello-pangea/dnd` (opinionated list API) and Pragmatic DnD (keyboard dragging left to us). Native HTML drag and drop has neither
  and does not work with touch.
- `libs/core`: `postingBlocks` from `job-posting.ts` (#71) is reused for the Posting tab; nothing
  new.
- No API change. No adapter is added or changed.
- **PII.** Nothing new is stored. The board renders summaries only; the posting and notes are
  fetched when the application page is opened. Notes typed but not sent are kept in component
  state, never in `localStorage` or the address. Analytics events (`cookieless-analytics`) record
  the view and the stage moved to — never a role, company or amount.
- **Zero LLM spend.**

## Non-goals

- Making Applications the landing section. That waits for #127, which gives the page an "Up next"
  strip worth landing on.
- Company logos. Fetching a logo by company name is a third-party request carrying what the
  candidate is applying to; a monogram costs nothing and leaks nothing.
- Bulk actions (multi-select, bulk move, bulk archive).
- Custom columns, card fields or swimlanes.
- A mobile drag experience beyond what the "Move to…" menu offers; on narrow screens the board is
  swipeable columns and moves are made from the menu.
