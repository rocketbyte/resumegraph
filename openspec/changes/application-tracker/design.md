# application-tracker — Design

## Information architecture

The rail after the whole job-search set (#122–#129) has shipped. This change builds only the
Applications row; each other row arrives with its own change.

```
┌──────────────────────────┐
│ [✦ Tailor to job]        │  primary action (unchanged)
│ ──────────────────────── │
│ JOB SEARCH               │  new group — the frame
│  ▣ Applications     (3)  │  #124 · badge = overdue+today, #127
│  ▦ Calendar              │  #126
│ WORKSPACE                │  what the candidate makes for each job
│  ▤ Documents             │
│  ✉ Cover letters         │
│  ☑ Assessments    Soon   │
│ ──────────────────────── │
│ CAREER                   │
│  ◉ Career profile        │
│                          │
│ [plan · account]         │
└──────────────────────────┘
```

**Why Job search sits above Workspace.** Reading top to bottom, the rail says: _do the work_
(Tailor), _for the search you are running_ (Job search), _with these documents_ (Workspace), _drawn
from your career_ (Career). The documents group stays named Workspace: renaming Documents' group to
"Documents" would put a group and a row under one word.

**Why Insights is not a row.** Insights (#128) are a view of the same applications, so they are a
third view on the Applications page, not a destination with nothing of its own. Two rows keep the group light.

Each row owns its paths explicitly (`owns`), per the existing rule that exactly one row is current:
`/applications` and `/applications/*` belong to Applications.

## Routes and address state

| Path                | State in the address                                                            |
| ------------------- | ------------------------------------------------------------------------------- |
| `/applications`     | `view=board\|list` (+ `insights`, #128), `q`, `archived=1`, `stage` (list only) |
| `/applications/new` | opens the create dialog over the page beneath it                                |
| `/applications/:id` | `tab=overview\|notes\|posting` (+ documents, interviews)                        |

`view` falls back to the device's last choice, then to `board` on wide screens and `list` below
720px. The create dialog has its own path so "Add application" from anywhere (the empty library,
the Calendar later) can link to it, and Back closes it — the same pattern the plan surface uses.

## The board

```
Saved (4)      Applied (7)     Screening (2)   Interviewing (3)  Offer (1)  Accepted  ▸ Closed (9)
┌───────────┐  ┌───────────┐
│ (A) Acme  │  │ (G) Globex│
│ Sr. Data  │  │ Analyst   │
│ Analyst   │  │ Remote ·  │
│ Remote    │  │ $90–110k  │
│ $140–160k │  │ 12d       │   ← days in stage, muted; amber at 14d+ in Applied
│ ★★★★      │  │ 📄 ✉      │   ← linked resume / letter (#125)
└───────────┘  └───────────┘
```

- A card shows: monogram (first letter of the company on a tint derived from the name — stable,
  not random), role, company, location or work mode, the salary — **your ask** ("Asked €78k") when recorded,
  else the posted range — compacted per locale
  (`Intl.NumberFormat` with `notation: 'compact'`), days in the current stage, interest. #125 adds
  document glyphs; #126 the next-interview chip; #127 a due marker.
- **Days in stage** is the one number that tells a candidate an application has gone quiet. It is
  muted, and turns to the warning tone (with an icon, never colour alone) after 14 days in Applied
  or Screening — the point at which a follow-up is conventional and #127's suggestion fires.
- Columns sort by last activity, newest first. There is no manual ordering within a column: a
  stored rank would be a write per drag for a preference nobody asked for.
- **Closed** is collapsed into a narrow column showing its count; expanding it lists cards with
  their reason (Rejected / Withdrawn / No response) as a badge. It is collapsed because a candidate
  ten weeks in has more closed applications than open ones, and they are not what the board is
  for.
- **Drag** uses `@dnd-kit` with pointer, touch and keyboard sensors. Keyboard: focus a card, Space
  to lift, arrows across columns, Space to drop, Escape to cancel; every step is announced by a
  live region in the active locale ("Acme, Senior Data Analyst, moved to Interviewing"). Dropping
  onto Closed opens a small menu asking which closed stage.
- **Narrow screens** (< 720px): one column per screen width, scroll-snapped, with the stage names
  as a scrollable tab strip above. Drag is disabled; the card's menu offers "Move to…".

## The list

Columns: Role & company · Stage · Applied · Posted · Asked · Last activity. Salary columns sort
within a currency and period (never across them); rows without a figure sort last. Sortable by each (in the
address as `sort`), filterable by stage. Below 720px each row collapses to two lines (role and
company; stage badge, applied date). Rows are links; the menu at the row's end carries the same
actions as a card's.

## Creating an application

A dialog, not a page: two required fields (Role, Company), then Stage (segmented, default Saved),
Posting link, Location, Work mode; "More details" reveals Salary (currency defaulting to the
locale's, period, posted min/max, asked) and Source. **Create** lands on the application's page,
Overview tab. Pasting a posting is on the Posting tab, not here — the dialog stays short enough to
fill while a recruiter is on the phone.

## The application details (a sheet, not a page)

Built as a shadcn `Sheet` at `/applications/:id` over the board or list — the owner prefers drawers
to modals and pages here: the board stays in view, Back closes it, and the address can be linked.
The layout below is what the sheet holds; the At a glance rail is folded into Overview.

```
← Applications
(A) Senior Data Analyst                                           [⋯]
    Acme · Berlin · Hybrid
    ● Saved ─ ● Applied ─ ◉ Screening ─ ○ Interviewing ─ ○ Offer ─ ○ Accepted   [Close as… ▾]

[Overview] [Documents] [Interviews] [Notes] [Posting]              │ AT A GLANCE
                                                                     │ Stage   Screening · 3d
 Key facts            [Edit]                                         │ Applied 2 Oct 2026
  Employment  Full-time      Source  Referral                        │ Salary  €70–80k / yr
  Deadline    20 Oct 2026    Interest ★★★★                           │ Asked   €78k
  Tags        analytics, fintech                                     │ Next    —   (#126/#127)
 Compensation         [Edit]                                         │
  Posted €70,000 – €80,000 / year · Asked €78,000 · Offer —         │
 Stage history                                                       │
  Screening 13 Oct · Applied 2 Oct · Saved 28 Sep                    │
```

- The **stage control** is a stepper of the six pipeline stages: completed stages filled, current
  ringed, later stages hollow; pressing one moves the application there. "Close as…" offers the
  three closed stages; a closed application shows its reason in place of the stepper with
  "Reopen", which returns it to its last pipeline stage. Every stage carries a label as well as its
  dot — never position or colour alone.
- **Tabs** are the existing `Tabs` primitive; this change ships Overview, Notes and Posting. The
  tab strip scrolls horizontally on narrow screens rather than wrapping.
- **At a glance** (≥ 1100px) repeats what a candidate checks before a call. Below that width it is
  dropped — Overview already shows it.
- The overflow menu: Edit details, Archive / Restore, Delete. Delete confirms and says what goes
  with it (notes; later, interviews and reminders) and what does **not** (resumes and letters,
  which belong to the library).

### Notes

A composer at the top (grows as typed, ⌘/Ctrl + Enter saves) and the activity log below, newest
first: notes as cards with edit/delete, stage changes as one-line system entries with an icon
("Moved to Screening · 13 Oct"). "Load more" pages the log.

### Posting

If the application has no posting: an empty state with a large paste box and **Save**, and the
posting link if one is set. With one: the text reflowed by `postingBlocks` (#71), a capped reading
measure, **Edit**, and "Open original" (`rel="noopener noreferrer"`, `target="_blank"`). #125
replaces this tab's body for a posting linked to a tailored run with the annotated view.

## Optimism and failure

- A stage move updates the cache first, then `PUT /stage`; a refusal restores the card and toasts
  the reason. Moves are queued per application so two quick drags land in order.
- An edit sends `If-Match` with the last `ETag`; a `412` refetches, keeps the candidate's unsaved form values, and
  shows "This application changed in another tab. Review and save again."
- Every failure path calls the client's existing error reporter; no `.catch(() => undefined)`.

## Empty states

- No applications: what the tracker is for in one sentence, **Add application**, and — once #125
  ships — **Track a resume you have tailored**.
- A search with no hits: the term, and **Clear search**.
- Archived view with nothing: "Nothing archived."
