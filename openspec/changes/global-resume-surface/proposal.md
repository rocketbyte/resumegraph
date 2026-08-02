# global-resume-surface

## Why

`career-profile-core` (#39) builds the record and gives it three endpoints. Nothing
in the product can see it, and nothing can create one: the only writer is a `PUT`
that no screen calls. A record that exists only in Firestore is a migration waiting
to happen, not a feature.

There is also a sequencing problem worth naming. #41 builds a profile from an
uploaded résumé, which needs a model call, metering, and a merge that has to be
reviewed by a human. If the **first** way to get a profile is the one with an LLM in
it, then the record's storage, its editing, its provenance display and its deletion
all get exercised for the first time behind a model call — and every defect in them
looks like a model defect. Building the by-hand path first inverts that: by the time
ingestion arrives, everything downstream of it already works.

Finally, the by-hand path is not a stopgap. A candidate with no résumé to upload —
a first job, a career change, someone whose only CV is on a networking site they
would rather not export — currently cannot use this product at all. The intake
requires a document. "Start from scratch" is the missing front door, and it costs
nothing to run because it calls no model.

## What Changes

- **A `Global resume` section in the sidebar, first in Workspace.** It goes above
  Documents because it is what Documents are made from. `Documents` continues to
  list tailored résumés and is not touched.

- **`/global-resume` — one route, three honest states.**
  - **No record yet**: an empty state that explains what the global résumé is, what
    it will be used for, and offers **Start from scratch**. (The second entry,
    _Build it from a résumé you already have_, is added by #41; until then it is
    absent, not disabled — a control that does nothing is worse than none.)
  - **A record**: the document, rendered through the template the owner chose and
    edited in place.
  - **Failed to load**: what happened and a retry, in place.

- **Start from scratch, with no model call.** A short form takes the only facts
  nothing can be invented from — name, and whatever contact details the candidate
  wants shown — and creates a profile whose sections carry #37's **placeholder
  guidance**: text that describes what belongs there, can never become content, is
  never stored as a value, and is never exported. The candidate lands directly in
  the editor with a document that shows them the shape of the thing they are filling
  in. This is exactly the mechanism #37 built for added sections, used for a whole
  document.

- **The editor stops being bound to a run.** Today it edits `runs/{id}.presentation`
  — an overlay over a résumé the writer produced. The global résumé has no run and
  no overlay: its edits change the record itself. The editor's document surface
  therefore takes **a résumé object and a way to save one**, and the two callers
  supply their own. This is a refactor of what the editor depends on, not of what it
  does or how it looks.

- **Provenance is visible, not just stored.** A panel lists the sources the record
  was built from and when each was added; selecting a field shows what supports it.
  Before #41 there is one source per profile and the panel is nearly empty — which is
  correct and worth seeing, because it is the same panel that has to stay honest once
  a record is built from four documents.

- **The privacy trade is stated where it is made.** The screen says plainly that the
  global résumé is kept until deleted, unlike a tailored run, and offers **Delete my
  global résumé** — a confirmed, destructive action that removes the record and
  leaves the account, its runs and its documents intact.

## Capabilities

### New Capabilities

- `global-resume`: the candidate's view of, and control over, their accumulated
  career record — creating it by hand, reading it, editing it, seeing where its
  content came from, and deleting it.

### Modified Capabilities

- `app-shell`: adds the Global resume section to primary navigation.
- `template-editing`: the editor edits a résumé object supplied by its caller,
  rather than one it fetches from a run.

## Impact

- **Code**: `apps/web/src/routes/GlobalResume.tsx` (new),
  `apps/web/src/features/profile/` (new — empty state, from-scratch form, sources
  panel, delete confirmation), `apps/web/src/shell/Sidebar.tsx`,
  `apps/web/src/app/routes` (route table), `apps/web/src/api.ts` (a client for #39's
  three endpoints), and `apps/web/src/features/template/` where the editor's source
  becomes a prop.
- **API**: **none.** Every call this screen makes is an endpoint #39 already ships.
- **LLM cost**: **zero.** Start from scratch calls no model — that is the point of
  building it first. No prompt, node, or call site is added.
- **PII**: no new data class and no new exposure. The same record, the same owner,
  the same three endpoints. What changes is that the owner can finally **see and
  delete** what is held about them, which narrows the product's privacy position
  rather than widening it. The from-scratch form collects only what the candidate
  types. Placeholder guidance is never stored as a value, so an abandoned
  from-scratch profile holds a name and nothing else.
- **Depends on**: `career-profile-core` (#39) for the record and its API;
  `document-composition` (#37) for placeholder guidance and for a document whose
  sections can be added and removed — a from-scratch résumé is unusable without
  both; `editor-usability` (#35) for autosave and undo, because a candidate typing
  a career from nothing will lose work without them.

## Non-goals

- **No export, download, or print from the global résumé.** It is the record, not a
  document for an employer: it is deliberately longer than any ATS guarantee holds
  for, and offering a download would invite someone to send it. Export stays on
  tailored résumés. Stated on the screen rather than merely omitted.
- **No building from an uploaded document.** That is #41 — it needs a model, a
  merge, and metering.
- **No change to Documents.** Tailored résumés keep their list, their page and their
  editor exactly as they are.
- **No template chooser on this screen.** The record renders in the template the
  owner last used; picking a template is a property of a document being sent
  somewhere, and this one is not.
- **No AI assistance.** No "improve this bullet", no suggestion, no rewrite. Adding
  one here would make the record's own contents partly model-written, which is the
  one thing the provenance panel exists to rule out.
- **No mobile editing surface**, for the reason `editor-usability` (#35) already
  recorded. The empty state, the sources panel and the delete action work on a
  phone; editing a US Letter document does not.
