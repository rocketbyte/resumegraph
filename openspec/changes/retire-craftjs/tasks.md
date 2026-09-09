## 1. The registry, with nothing using it yet

- [x] 1.1 `libs/resume-templates` — add `fields/field-registry.tsx`: a context holding `enabled`,
      the selected path, each registered field's value, and `register` / `set` / `select`. Keyed by
      the résumé's own paths, because the path is already the identity and the node id was a layer
      between us and it (`design.md` D1).
- [x] 1.2 `libs/resume-templates` — `useField(path, initial)`: registers on mount, unregisters on
      unmount, and returns `{ value, selected, select, set }`. This is the whole surface a node
      component needs — it is what `useNode` was being used for.
- [x] 1.3 `libs/resume-templates` — coalesce writes. `EditableText` currently leans on
      `setProp(cb, 500)` to absorb a burst of keystrokes; a write per character reaching React
      state is the regression to avoid (D5). `saveSoon` already sits beside every call doing the
      same job for the network.
- [x] 1.4 `libs/resume-templates` — `values()` returns the same `Record<path, EditValue>` shape
      `valuesFromNodes` produces today, including the `cleanList` treatment of list fields, so
      `presentationEdits` is untouched.
- [x] 1.5 `libs/resume-templates` — unit-test the registry alone: register/unregister, values, and
      that an unmounted field leaves no value behind.

## 2. One node type at a time, suite green between each

- [x] 2.1 `libs/resume-templates` — `EditableText` on the registry. Same props, same rendered DOM,
      same in-place behaviour. It is the largest and most-tested node, so it is the one that proves
      the model (D6).
- [x] 2.2 `libs/resume-templates` — `EditableInlineList`.
- [x] 2.3 `libs/resume-templates` — `EditableBulletList` LAST of the three: it `splice`s inside
      `setProp`, mutating an Immer draft, and is the one place Craft's Immer integration is
      load-bearing rather than incidental. It becomes an explicit copy (D5).
- [x] 2.4 After each of 2.1–2.3: `nx test resume-templates` and `nx test web` green. The gate is
      `editsFromNodes` producing the same overlay for the same document.

## 3. The rest of the consumers

- [x] 3.1 `libs/resume-templates` — `LinkField`: its scan of `state.nodes` for a node carrying a
      path becomes a lookup by that path, and the two `setProp` writes become two `set` calls. The
      `href` written into the text's node stays a separate write — it is what makes the document an
      anchor and therefore what makes the link followable in the export.
- [x] 3.2 `libs/resume-templates` — `CustomSections`.
- [x] 3.3 `libs/resume-templates` — the four templates' `<Element is={…}>` become ordinary JSX.
      Their `entries.tsx` files too. Twelve files, mechanical.
- [x] 3.4 `libs/resume-templates` — `TemplateDocument` drops `Editor`/`Frame` for the registry's
      provider, keeping `enabled={false}` as the read-only case that the preview and the export
      renderer both take.
- [x] 3.5 `apps/web` — `TemplateEditor` drops `Editor`/`Frame` and its resolver.
- [x] 3.6 `apps/web` — `serialize.ts`: `valuesFromNodes` reads the registry. `presentationEdits`,
      `editsFromSerialized` and the overlay's shape do not move.

## 4. Take the fence down

- [x] 4.1 `libs/resume-templates` — delete `LOCKED_RULES`. There is no drag, drop or move to
      refuse once there is no page builder underneath (D4).
- [x] 4.2 `libs/resume-templates` — KEEP `FORBIDDEN_NODE_PROPS` and `BOUNDED_NODE_PROPS`. They are
      not about Craft: they say a field may carry `bold`, `align`, `ink`, `href` from the catalog
      and never a style, class or dimension. That rule outlives any editing mechanism.
- [x] 4.3 `libs/resume-templates` — `nodes.spec.tsx`: the movement assertions become assertions
      that no such capability exists, matching the requirement's new wording. The presentational-
      prop assertions are unchanged.
- [x] 4.4 `libs/resume-templates` — `registry.ts` loses its Craft `Resolver`; `TEMPLATE_RENDERERS`
      keeps `Document` and the registry test that catalog and renderers name the same templates.
- [x] 4.5 `libs/resume-templates` — drop `@craftjs/core` from `package.json`, and confirm nothing
      in the workspace imports it: `grep -rn "@craftjs" libs apps` returns nothing.

## 5. Prove nothing moved

- [x] 5.1 **The one invariant.** A document saved before and after this change produces a
      byte-identical overlay. Add a fixture-based test if one does not already cover it — this is
      the whole risk of the change in a single assertion.
- [x] 5.2 `libs/resume-templates` — `LinkField.spec.tsx`'s editing-vs-reading DOM comparison still
      passes for all four templates. It is the cheapest proof that the rendered document did not
      change shape.
- [ ] 5.3 Export: render a résumé through `render.integration.spec.ts` against a local Gotenberg
      and confirm the page count and the text layer are unchanged (`CVGS_RENDER_IT=…`).
- [x] 5.4 `nx affected -t lint typecheck test build` and `nx format:check` green.
- [ ] 5.5 Confirm by hand that in-place editing still feels the same: click, type, wrap a long
      bullet, select another field. The suites assert the DOM and the overlay; how a
      `contenteditable` behaves under a caret is not something they measure.
- [x] 5.6 `openspec validate retire-craftjs --strict`.
