## 1. Free the editor from the run (`apps/web`)

- [x] 1.1 Split `EditResume.tsx`: the **screen** keeps loading, saving and its route chrome; the
      **editor** takes `resume`, `presentation`, `onChange`, `onSave`. No fetch inside the editor.
- [x] 1.2 The run screen passes exactly what it already had — writer output plus overlay — and keeps
      saving an overlay. Nothing about the tailored path's guarantees moves.
- [x] 1.3 Acceptance for the refactor: the existing editor and template test suites pass
      **unmodified**. A test that had to change is evidence the refactor was not behavior-preserving.
- [x] 1.4 `ResumePresentation` comment: a career record carries a presentation for template and
      formatting with an **empty `edits` list**, because the record _is_ the content. Written down so
      nobody later "fixes" the empty list.

## 2. The client (`apps/web`)

- [x] 2.1 `careerProfileClient` over #39's three endpoints — `get` (404 is a value, not an error),
      `put` (carries `base_version`, surfaces `409` as a distinct outcome), `remove`.
- [x] 2.2 A hook holding the record, its version, and the load/save/conflict states. One owner of
      that state, so the screen never re-derives it.
- [x] 2.3 Tests against a fake client covering: absent, present, load failure, save failure,
      conflict.

## 3. Navigation (`apps/web`)

- [x] 3.1 `Sidebar.tsx` — Global resume first in the workspace group, with its own `owns` predicate.
      The predicate is explicit, not prefix matching, for the reason already recorded there.
- [x] 3.2 Route table: `/global-resume`, behind the auth gate like every other workspace route.
- [x] 3.3 Test that exactly one entry is current on each of `/global-resume`, `/resumes`,
      `/resumes/:id/editor` and `/resumes/new`.

## 4. The empty state and starting from scratch (`apps/web`)

- [x] 4.1 Empty state: what the record is, what it is used for, and one action — Start from scratch.
      No control for the build-from-a-document path that #41 adds.
- [x] 4.2 The form: name (required) and the contact details the candidate chooses to show. Nothing
      else — every other fact belongs in the document.
- [ ] 4.3 On submit: `PUT` a record whose sections carry #37's placeholder guidance, with one source
      of kind `manual`, then route into the editor.
- [x] 4.4 Assert no model call and no meter reservation on this path — the fake LLM records zero
      calls, the fake meter zero reservations.
- [x] 4.5 Assert placeholder guidance is never written as a value: read the stored record back and
      confirm its section content is empty, not the guidance text.

## 5. Reading and editing the record (`apps/web`)

- [x] 5.1 The screen renders the record through the refactored editor, saving the **record** —
      `profile.resume` — not an overlay.
- [ ] 5.2 Autosave and undo come from #35 unchanged; the save additionally carries `base_version`.
- [x] 5.3 Conflict: a refused save tells the candidate the record moved on and offers to reload.
      Never a silent overwrite, never a silent discard of their typing.
- [x] 5.4 Load and save failures render in place with a retry, in the shape #35 established.

## 6. Provenance (`apps/web`)

- [x] 6.1 Sources panel beside the document: each source's kind, label and date, from
      `profile.sources`.
- [x] 6.2 On selection, the selected field's support, resolved with `sourcesFor` from `libs/core`.
      The screen does not walk the provenance list itself.
- [ ] 6.3 A field the candidate typed reports their own editing — the `withManualEdit` rule from #39,
      applied on save.
- [x] 6.4 Tests for one source, several sources, and a manually edited field.

## 7. Retention and deletion (`apps/web`)

- [x] 7.1 One sentence on the screen: the record is kept until deleted, unlike a tailored run.
      Placed with the record, not in settings — the people who read a policy page are not the people
      making this choice.
- [x] 7.2 Delete action with a confirmation naming what goes (the record) and what stays (the
      account, the runs, the documents).
- [x] 7.3 After deletion the screen returns to the empty state; a test asserts runs and documents are
      untouched.

## 8. The absent export (`apps/web`)

- [x] 8.1 No export, download or print control on this screen — asserted, not merely omitted.
- [x] 8.2 A line saying why, linking to Tailor to Job. A missing control with a reason teaches the
      product; a missing control without one reads as a bug.

## 9. Verification

- [x] 9.1 `openspec validate global-resume-surface --strict` passes.
- [x] 9.2 `pnpm nx affected -t lint typecheck test build` passes; `format:check`, `sync:check` clean.
- [ ] 9.3 In a browser, end to end: no record → start from scratch → land in the editor on a
      placeholder document → type a role → reload and see it → check the sources panel → delete →
      back to the empty state, with Documents intact.
- [ ] 9.4 Open a tailored résumé's editor and confirm it is unchanged — same chrome, same saving,
      same output.
