# resume-template-editor

## Why

The product's central promise — stated in `openspec/config.yaml` — is that it "tailors a
candidate's resume to a specific job posting **and exports it through ATS-safe templates**." The
first half ships. The second half does not exist: `writer` emits a `ResumeObject` and the web app
renders it through `ResumeView`, a single un-named, un-chooseable layout whose typography is the
app's own design-system tokens. Open a finished resume in dark mode and the "document" is dark
grey. There is no paper, no page geometry, no template, and nothing to choose between.

Two consequences follow from that gap.

**The candidate cannot use the output.** The one artifact the product exists to produce is a
web panel. A recruiter needs a page. `ResumeView` has no page box, no print rules, no fixed
measure — printing it yields the app's chrome and a document that reflows to whatever the viewport
was. The final step of the flow ends in a copy-to-clipboard button, which is why the free plan's
one honest output line is "ATS-safe **plain-text** copy out."

**The candidate cannot correct it.** The writer is grounded and careful, and it is still a model:
a title is abbreviated, a bullet runs three words too long for the page, a skill group is named
something the candidate would not say. Today the only repair is to re-run the whole tailoring —
three LLM calls — to fix a comma. The product refuses to invent experience but gives the person
whose experience it is no way to have the last word on the wording.

There is also a pricing decision already recorded in the code and honored by nothing.
`libs/core/src/lib/plans.ts` declares a `template_export` entitlement, grants it on Starter and
Pro, and carries this comment: _"`template_export` is granted here and read by nothing yet — the
template/export change checks it."_ A test (`plans.spec.ts`) currently holds the catalog honest by
forbidding paid plans from advertising the word "template" while nothing implements it. This is
the change that reads the grant and lifts that prohibition.

## What Changes

- **Templates become a first-class, framework-free concept.** `libs/core` gains a **template
  catalog** — id, name, description, page size, and the ATS properties each template guarantees —
  as data, exactly the way `PLANS` is data. Adding template #2 is a catalog entry plus a renderer,
  never a refactor of the editor.

- **The first template is the Harvard-style resume**, rebuilt to the supplied reference: US Letter
  page geometry, centered name block, rule-underlined section headings, two-column experience
  entries (employer/title left, location/dates right), hanging-indent bullets, and an inline
  `Category: item, item` skills block. It renders **on paper, in paper colours, in both app
  themes** — a document is not a themed surface.

- **The document becomes editable — text only, design never.** A new
  **`/resumes/:id/design`** route hosts a Craft.js editor over the template. The candidate can
  retype any text the resume contains and add, reword, or remove bullets. They cannot move a
  section, resize anything, change a font, drop a component, or reach a style property: every node
  in the tree declares `canDrag`/`canDrop`/`canMoveIn`/`canMoveOut` as `false`, and **no editable
  node accepts a style, class, or layout prop at all**. The design is not "hard to break"; it is
  not addressable.

- **The edit is stored as an overlay of domain field paths, not as a Craft.js tree.** What
  persists is `{ template_id, edits: { "experience.0.bullets": [...], "summary": "..." } }` — the
  paths named in `ResumeObject`, each carrying a whole replacement value. The serialized editor
  tree is a **derived transport**, produced by `query.serialize()` and mapped back to domain paths
  on save; it is never what the database holds. This is what keeps the roadmap's promise that
  "same resume, different template" is a data operation: switching templates re-projects the same
  resume and the same edits through a different renderer, losing nothing.

- **The writer's output is never overwritten.** `result.resume_object` remains exactly what the
  model produced; the presentation overlay sits beside it. So the run stays auditable ("this is
  what the AI wrote, these three fields are what you changed"), an edit is reversible by deleting
  the overlay, and no edit can corrupt the grounding record.

- **`GET /runs/:id` carries the presentation and `PUT /runs/:id/presentation` stores it** —
  owner-scoped, Zod-validated, **unmetered**, and making **no LLM call**. Both additions are
  optional, so an older client parses the response unchanged.

- **The template becomes printable, and printing is where `template_export` is enforced.** The
  page carries `@page` rules at real Letter geometry, so the browser's own Save-as-PDF produces a
  correct document with a real text layer. That action — not template selection, not editing — is
  gated on the entitlement the catalog already sells, because `template_export` is the name of an
  export, not of an editor. Starter and Pro gain one honest inclusion line; Free keeps its
  plain-text copy-out and the full designer, and is routed to `/plans` from the print action.

## Non-goals

- **No server-side PDF rendering.** `@react-pdf/renderer` would mean authoring every template
  twice — once as DOM for the editor, once as react-pdf primitives — and keeping the two pixel-
  identical forever. That is the whole content of the next change (`resume-pdf-export`, #30), and
  the `latex-rendering` path after it (#31). This change ships the print stylesheet that makes the
  browser's own export correct, and nothing server-side.

- **No second template.** The catalog, the registry, the node set, and the overlay are built so
  that template #2 is a data entry plus one renderer file. Shipping three at once would triple the
  fidelity work — each needs its own locked type scale, page geometry and print rules — to prove
  nothing the first one does not already prove.

- **No free-form page builder.** No component palette, no drag-and-drop, no section reordering, no
  colour or font controls, no user-authored templates. The value here is that the design is
  **locked**: a candidate cannot produce an ATS-hostile document with this editor, which is a
  guarantee a general-purpose builder cannot make.

- **No LLM assistance inside the editor.** No "improve this bullet" button, no rewrite-on-select.
  The moment the editor can call a model it acquires a per-keystroke cost profile and an
  ungrounded-text path, and this change would need metering. The candidate's own typing is
  grounded by definition — they are the source.

- **No structural editing of the resume.** Adding a whole job, a degree, or a skill group is not
  in scope; the overlay replaces values at existing paths. Bullets are the one list whose length
  the candidate controls, because a bullet is a sentence about work already claimed, not a new
  claim.

- **No versioning or edit history.** One overlay per run, last write wins.

## Capabilities

### New Capabilities

- `template-rendering`: the framework-free **template catalog** and the locked renderers over
  `ResumeObject`. Owns the Harvard template's fidelity requirements — page geometry, type scale,
  paper colours independent of app theme, print rules, and the ATS constraints the knowledge base
  requires of any rendered document (single column, no tables, no graphics, real text).

- `template-editing`: the **constrained editor** and the **presentation overlay**. Owns the
  domain field-path model, the overlay's apply semantics, the immutability rules every editable
  node obeys, and the persistence contract.

### Modified Capabilities

- `runs-api`: the run view SHALL carry a stored presentation, and the API SHALL expose an
  owner-scoped, unmetered endpoint that stores one — without altering the tailored result.
- `resume-library`: a saved resume SHALL open in the template designer, and the library SHALL
  show which template a resume is presented in.
- `tailoring-ux`: the review step SHALL offer the designer as the next step after a finished run,
  rather than ending at copy-to-clipboard.
- `billing-plans`: `template_export` SHALL be an honored entitlement rather than a recorded-but-
  unread one, and the plans that grant it SHALL advertise it.

## Impact

**Code**

- `libs/core` (new) — `src/lib/template.ts`: `TEMPLATES` catalog, `TemplateIdSchema`,
  `ResumePresentationSchema`, `ResumeFieldPathSchema`, and the pure `applyPresentation(resume,
edits)` / `presentationEdits(base, edited)` functions. Zod only, no React, no Craft.js.
- `libs/core` — `runs-contract.ts` gains an optional `presentation` on `RunViewSchema` and the
  `PutPresentationRequestSchema`; `ports/run-store.ts` gains an optional `presentation` on
  `RunRecord`; `plans.ts` gains the inclusion copy; `plans.spec.ts` drops `template_export` from
  `UNIMPLEMENTED`.
- `apps/api` — `src/routes/runs.ts`: `PUT /runs/:id/presentation` and the `RunView` projection.
  No adapter changes: the Firestore run store already writes arbitrary record patches.
- `apps/web` (new) — `src/features/template/`: the Craft.js editor (`TemplateEditor`), the locked
  node set (`EditableText`, `EditableBulletList`, `TemplateSection`, `TemplatePage`), the Harvard
  renderer and its stylesheet, the registry, and the serialize→overlay mapping.
- `apps/web` — `src/routes/DesignResume.tsx` and one route in `src/shell/AppShell.tsx`; entry
  points from `SavedResume.tsx` and the review step of `features/tailor/TailorWorkspace.tsx`.

**Dependencies**

- `@craftjs/core` (`^0.2.12`) is added to `apps/web` only. Its React peer range includes 19. It
  is a **UI-layer** dependency: `libs/core` does not import it, `apps/api` does not import it, and
  nothing it serializes reaches the database.

**Contracts and data**

- `RunViewSchema` gains one **optional** object. `RunRecord` gains one **optional** field —
  Firestore documents written before this change parse unchanged and need no migration or backfill.
- One new route, `PUT /runs/:id/presentation`. Nothing about `POST /runs`, `POST
/runs/:id/answers`, `GET /runs`, or the SSE stream changes.
- No new Firestore collection and no new index. `RunSummary` is untouched, so the list stays
  summary-only.

**Cost**

- **Zero LLM spend change.** No prompt, node, model call, or model-output field is added or
  altered. Rendering, editing, template switching and printing are pure data operations over a
  resume the run already paid for — which is precisely the property the roadmap claims for
  templates.

**PII**

- The overlay is **resume text**, therefore personal data, and it is stored on the run record it
  belongs to — inside the existing PII boundary, under the same owner scope, in the same document
  the resume result already occupies. It creates **no new collection and no second copy in a new
  place**, so `pii-retention-deletion` (#28) deletes it by deleting the run it lives on; that
  change's scope needs no widening beyond naming the field.
- Nothing new leaves the runtime. The presentation endpoint's span carries the run id, the
  template id, and the **count** of edited paths — scalars — never a path's value, in keeping with
  `sentry-observability`'s rule that no payload is recorded.
- The library listing is unchanged and still returns no resume text.

**Risk**

- **Craft.js is a page-builder library being used to forbid page building.** If a future version
  changes rule semantics, the guarantee weakens silently. Mitigated by making immutability
  structural rather than configured — editable nodes have no style surface to reach — and by a
  test asserting every registered node declares all four movement rules as `false`.
- **An overlay path can dangle** if a run's result were ever rewritten. Run results are immutable
  once `done`, and an unknown path is ignored on apply rather than throwing, so the failure mode
  is a silently dropped edit, not a broken document.
- **Print fidelity varies by browser.** Page geometry, margins and font stack are pinned in CSS,
  but the browser owns pagination. This is stated to the candidate rather than hidden, and it is
  the reason #30 exists.
