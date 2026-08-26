# editor-structural-authoring — tasks

Ordered so that every step leaves the suite green and the editor usable. The domain moves first,
because the overlay's shape is what every later step is written against.

## 1. Domain — the overlay learns to add

- [x] 1.1 Add `LinkTarget` validation to `libs/core`: parse the value, accept only `http`/`https`,
      reject on scheme, whitespace, control characters and percent-encoded spoofing. Return a
      result the caller can report, never a silent drop.
- [x] 1.2 Add `CustomSectionSchema` (heading, entries, `author`) and `custom_sections` to
      `ResumeObjectSchema`, optional with an empty default. Assert a résumé without the field
      parses and yields `[]`.
- [x] 1.3 Widen `ResumeEdits` to the discriminated union (`set` | `append` | `drop` | `section`),
      with `kind` defaulting to `set` on read. Assert every overlay fixture written before this
      change parses and applies identically.
- [x] 1.4 Extend `applyPresentation` to resolve appends, drops and custom sections into the
      returned `ResumeObject`. Keep the existing fallback: an overlay that will not apply renders
      the writer's résumé.
- [x] 1.5 Extend `presentationEdits` so structural operations survive the diff — today it filters
      everything that is not an existing field path.
- [x] 1.6 Assert a `drop` naming anything other than one of the overlay's own additions is refused
      by validation.
- [x] 1.7 Confirm the writer's output schema still cannot express a custom section, by test.

## 2. Rendering — four templates and the text export

- [x] 2.1 Render `custom_sections` in `HarvardDocument`, `ExecutiveDocument`, `MeridianDocument`
      and `CobaltDocument`, reusing each template's own section machinery.
- [x] 2.2 Assert a résumé with no custom sections renders byte-identically to before.
- [x] 2.3 Render a field's link target as an anchor with `rel="noopener noreferrer"`, without
      changing the field's box.
- [x] 2.4 Carry the address into the ATS-safe plain-text export, which cannot hold an annotation.
- [ ] 2.5 Extend pagination fixtures to cover a document whose custom sections push it past a page
      boundary.

## 3. Editor — three named actions, still locked

- [x] 3.1 Add `href` to `BOUNDED_NODE_PROPS` with its domain type; leave `FORBIDDEN_NODE_PROPS`
      untouched. Extend `nodes.spec.tsx` so a free-string formatting prop still fails.
- [x] 3.2 Give `EditableText` an optional validated `href`, refused visibly when invalid.
- [x] 3.3 Add the link control to the rail's field group, alongside the existing bounded
      formatting controls.
- [x] 3.4 Add "add entry" and "add section" as rail actions. No palette, no drag connector, no
      canvas — assert this rather than assume it.
- [x] 3.5 Allow removing a candidate-authored entry; refuse removing a writer-produced one, with a
      visible explanation, matching the last-bullet refusal.
- [x] 3.6 Assert authored nodes declare the same `LOCKED_RULES` and bounded props as written ones.

## 4. Persistence and the surrounding surfaces

- [x] 4.1 Confirm the widened overlay round-trips through `RunStore` and the runs API unchanged —
      no port change is expected, so a change here is a signal something was designed wrong.
- [ ] 4.2 Have the attribution surface read `author`. NOT DONE, and not vacuous: nothing consumes
      the marker yet, so authorship is stored and honoured by the domain but no screen distinguishes
      a candidate-authored section from a written one. The guarantee is recorded in the data; making
      it visible is outstanding.
- [x] 4.3 Confirm the match score and requirement audit are unchanged by candidate-authored
      content — they are derived against the writer's résumé and must stay that way.

## 5. Verification

- [x] 5.1 `openspec validate editor-structural-authoring --strict` passes.
- [x] 5.2 `pnpm nx run-many -t lint typecheck test build --all` green.
- [ ] 5.3 **Manual, in both engines:** export a document containing a linked field to PDF from
      Chromium and from WebKit, and confirm the link is followable in the resulting file. Browser
      print-to-PDF annotation behaviour is the one claim in this change that no automated test in
      this repo can hold.
- [ ] 5.4 Manual: append a role, add a custom section, reload, and confirm both survive; then
      re-run the writer and confirm both are still present and still identifiable.
