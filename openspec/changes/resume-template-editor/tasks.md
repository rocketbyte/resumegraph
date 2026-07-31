## 1. The domain (`libs/core`)

- [x] 1.1 `libs/core` — `src/lib/template.ts`: the `TEMPLATES` catalog as data (`id`, `name`,
      `description`, `page: 'letter' | 'a4'`, `ats: readonly string[]`), `DEFAULT_TEMPLATE_ID`,
      `TemplateIdSchema` derived from the catalog keys, and `templateDetails(id)`. Modelled on
      `plans.ts` — zod only, no React, no editor library.
- [x] 1.2 `libs/core` — same module: `ResumeFieldPathSchema` (segment grammar
      `root(.segment)*`, segments are lower-snake keys or array indices) and the forbidden-segment
      guard (`__proto__`, `constructor`, `prototype`). One named constant, documented once.
- [x] 1.3 `libs/core` — same module: `ResumePresentationSchema` = `{ template_id, edits:
{ path, value }[], updated_at }`, and `PutPresentationRequestSchema` (template + edits, no
      timestamp — the server owns that). The overlay is a **list, not a keyed map**: `RunStore.update`
      writes through Firestore's `set(…, { merge: true })`, which deep-merges maps, so a removed edit
      would survive its own removal. Paths are unique, enforced by a schema refinement.
- [x] 1.4 `libs/core` — `applyPresentation(resume, edits): ResumeObject`: pure, no I/O, replace-at-
      path on a structural clone, container-must-exist and index-in-range checks, unresolvable path
      **skipped** not thrown, result parsed by `ResumeObjectSchema`. Never mutates its input.
- [x] 1.5 `libs/core` — `presentationEdits(base, values): ResumeEdits`: the inverse projection used
      by the editor's save path — keeps only the paths whose value differs from `base`, element-wise
      on arrays, sorted by path so two saves of the same document produce identical overlays.
- [x] 1.6 `libs/core` — `src/lib/template.spec.ts`: every scenario in the `template-rendering`
      catalog requirement and the `template-editing` overlay requirements — complete entries,
      unknown id refused, default resolves; replace-not-merge, unresolvable path skipped,
      prototype path rejected, schema-breaking edit refused, input unmutated, empty overlay is a
      no-op, and `applyPresentation(base, presentationEdits(base, x))` round-trips to `x`.
- [x] 1.7 `libs/core` — `runs-contract.ts`: add `presentation: ResumePresentationSchema.optional()`
      to `RunViewSchema`; export the put-request schema. Optional is what keeps every existing
      client parsing. Add `presentation?: ResumePresentation` to `RunRecord` in
      `ports/run-store.ts`. Export the new module from `src/index.ts`.
- [x] 1.8 `libs/core` — `plans.ts`: add the `template_export` inclusion line to `starter` and
      `pro`; `plans.spec.ts`: remove `template_export` from `UNIMPLEMENTED` and add the assertion
      that a plan granting it now names it, plus the over-claim guard (no "PDF", no "LaTeX", no
      template count).

## 2. The API (`apps/api`)

- [x] 2.1 `apps/api` — `src/routes/runs.ts`: `PUT /runs/:id/presentation`. Owner-scoped via the
      existing `deps.owner(c)`; run fetched with `runStore.get(id, owner)`; 404 for missing **and**
      for another owner's run. Body parsed with `PutPresentationRequestSchema`; edits validated by
      applying them to `result.resume_object` and parsing the outcome — reject with 400, store
      nothing on failure. Writes `presentation` via `runStore.update`. **No metering call, no LLM
      call.**
- [x] 2.2 `apps/api` — `src/routes/runs.ts`: `GET /runs/:id` projection carries `presentation` when
      the record has one. `GET /runs` untouched (still `toRunSummary`).
- [x] 2.3 `apps/api` — telemetry: the route opens **no span of its own**. `RunStore` is already
      wrapped by the composition root's decorator, which records collection/operation and never an
      argument — adding attributes here would mean importing an SDK into a route, against the
      architecture rule. A test asserts `runs.ts` imports no observability SDK.
- [x] 2.4 `apps/api` — tests in `src/routes/runs.spec.ts` (or a sibling): store-then-read
      round-trip; non-owner gets 404 and nothing is written; unknown template → 400; schema-breaking
      edit → 400; second store replaces the first; `result.resume_object` unchanged after a store;
      usage counters and credits unchanged; fake LLM call count unchanged; a stored record with no
      `presentation` still parses.

## 3. Template rendering (`apps/web`)

- [x] 3.1 `apps/web` — add `@craftjs/core@^0.2.12` to `apps/web/package.json` and install. Confirm
      it builds under Vite 8 / React 19 (`pnpm nx build web`) before writing UI on top of it.
- [x] 3.2 `apps/web` — `src/features/template/templates/harvard/harvard.css`: the locked
      stylesheet. Letter page box, document margins, literal paper colours (**not** theme tokens),
      the type scale, centred header, small-caps rule-underlined headings, two-column entry rows,
      hanging-indent bullets, inline skills line. One file, one `.tpl-harvard` root class.
- [x] 3.3 `apps/web` — same stylesheet: `@media print` + `@page` — Letter size, zero page margin
      with the document's own margins inside, `break-inside: avoid` on experience entries,
      `break-after: avoid` on entry headings, and every editor affordance hidden.
- [x] 3.4 `apps/web` — `src/features/template/nodes/`: the locked node set — `EditableText`
      (single-line `<input>` / wrapping auto-grow `<textarea>`), `EditableBulletList`, and
      `EditableInlineList` (the comma-separated skills line). No structural node was needed: the
      document's structure is plain JSX inside one component and declares its editable fields as
      Craft.js **linked nodes**, so the layout is not merely locked but has no node to select. Each
      node: `useNode` for selection, `connect` only (**never** `connectors.drag`), `LOCKED_RULES`
      with all four movement predicates `false`, and a prop surface of `path` + content **only**.
- [x] 3.5 `apps/web` — `EditableBulletList` specifically: semantic `<ul>/<li>`; unselected renders a
      `<span>`, selected renders the borderless auto-grown `<textarea>` in the identical box;
      add/remove controls absolutely positioned in the page's right margin so they take no flow
      space; `setProp` mutations (`items.push` / `items.splice`) on the Immer draft; the last bullet's
      remove control disabled with a stated reason.
- [x] 3.6 `apps/web` — `templates/harvard/HarvardDocument.tsx`: the document over `ResumeObject`.
      Emits every populated section and omits empty ones; the contact separator is DRAWN by CSS
      between siblings so an absent detail cannot leave a stray bar; every editable leaf is an
      `<Element id={path}>` linked node carrying its own domain path.
- [x] 3.7 `apps/web` — `src/features/template/registry.ts`: `id → { meta, resolver, build }`. Adding
      a template is an entry here plus one renderer file — assert that in a test that walks the
      registry against the core catalog and fails if the two disagree.

## 4. The editor (`apps/web`)

- [x] 4.1 `apps/web` — `src/features/template/serialize.ts`: `editsFromSerialized(json, base)` —
      parse `query.serialize()`, collect `{path → value}` from nodes carrying a `path` prop, drop
      anything equal to `base` (via `presentationEdits`), return the overlay. This is the only
      place the Craft.js format is read, and nothing downstream of it knows Craft.js exists.
- [x] 4.2 `apps/web` — `TemplateEditor.tsx`: `<Editor>` (resolver from the registry) + `<Frame>`
      built from the applied resume, remounted by the caller's `key` of `${runId}:${templateId}`.
      Dirtiness is computed from CONTENT, not tracked as an event flag — an `EditsReporter` beside
      `<Frame>` re-derives the overlay whenever the node map changes, so the initial deserialize is
      not a change and restoring a field's original wording makes the document clean again.
- [x] 4.3 `apps/web` — `src/features/template/TemplateRail.tsx`: the template picker over the core
      catalog — name, description, page size, ATS properties. One entry today; built as a list, not
      a special case.
- [x] 4.4 `apps/web` — `useDesignerState.ts`: server state (the fetched `RunView`), `template_id`
      mirrored to `?template=` in the URL, and save status (`idle | dirty | saving | saved | error`).
      A template switch needs to collect nothing — the overlay is template-independent, so it simply
      re-projects. `beforeunload` guard while dirty or errored.
- [x] 4.5 `apps/web` — `src/api.ts`: `putPresentation(runId, req)` on the client interface, plus the
      test fake. `RunView` already carries the optional field from 1.7.
- [x] 4.6 `apps/web` — print: `window.onbeforeprint` clears the Craft selection so no `<textarea>`
      is mounted when the page paints; the export control calls `window.print()`.
- [x] 4.7 `apps/web` — the entitlement gate: `planHasGrant(usage.plan, 'template_export')` from the
      existing `GET /usage`. Gates the **export control only** — template choice and editing are
      ungated. Unentitled shows what unlocks it and links to `/plans?plan=starter`.

## 5. Wiring the surfaces (`apps/web`)

- [x] 5.1 `apps/web` — `src/routes/DesignResume.tsx`: the `/resumes/:id/design` route — rail, page,
      save/print bar, unfinished-run and load-error states. Registered in
      `src/shell/AppShell.tsx` after `/resumes/:id`.
- [x] 5.2 `apps/web` — `src/routes/SavedResume.tsx`: renders through `TemplateDocument` — the same
      component tree the designer edits, mounted `enabled={false}` — in the stored template or the
      catalog default, with edits applied. Adds the "Design" entry point. Insights aside unchanged.
- [x] 5.3 `apps/web` — `src/features/tailor/TailorWorkspace.tsx`: the review step gains the
      designer entry alongside copy-out. Interview, streaming and scoring untouched.
- [x] 5.4 `apps/web` — `src/features/tailor/resumeText.ts`: serialize the **presented** resume
      (`applyPresentation`) so copy-out reflects edits. Update its spec.
- [x] 5.5 `apps/web` — `src/features/template/template.css` (shell-level, not the template's):
      designer layout, rail, save bar. Uses design-system tokens — the chrome is themed even though
      the page is not.

## 6. Tests (`apps/web`)

- [x] 6.1 `apps/web` — `nodes/*.spec.tsx`: the lock. Every registered node declares all four
      movement rules `false`; no node's props include a presentational key; no node is a canvas;
      no node calls `connectors.drag`. Walks the registry so a new node cannot skip it.
- [x] 6.2 `apps/web` — `EditableBulletList.spec.tsx`: add appends, remove deletes the right index,
      the last bullet's control is disabled and states why, selection does not change the list's
      measured height, and a wrapping bullet stays multi-line while edited.
- [x] 6.3 `apps/web` — `serialize.spec.ts`: an untouched document yields an empty overlay; one
      edited bullet list yields exactly one entry keyed by its path; the overlay contains no
      component name or node id.
- [x] 6.4 `apps/web` — `HarvardTemplate.spec.tsx`: sections render for populated data and are
      absent for empty; no `<table>`, no `<img>`; contact line has no stray separator when the
      email is missing; a resume with one experience entry and no education renders cleanly.
- [x] 6.5 `apps/web` — `DesignResume.spec.tsx`: loads a run and renders it; template switch keeps
      unsaved typing; save calls the client once with the overlay; a failed save is reported and
      the edits survive; an unfinished run shows status and no designer; the export control is
      gated by the entitlement while editing is not.

## 7. Close-out

- [x] 7.1 Repo — `pnpm nx run-many -t lint test build` clean across `core`, `api`, `web`,
      `marketing`.
- [x] 7.2 `openspec` — `pnpm openspec validate resume-template-editor --strict` passes.
- [x] 7.3 `openspec` — `pii-retention-deletion` (#28): add `runs/{id}.presentation` to its stated
      deletion scope. One line — it lives on the run document, so the existing run deletion already
      removes it; the change must say so rather than leave it unnamed.
