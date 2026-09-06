## 1. The shared field (libs/resume-templates)

- [x] 1.1 `libs/resume-templates` — add `LinkField` under `nodes/`: takes the entry and its path,
      renders `EditableText` bound to `links[i].label` with `href={item.url || undefined}`, and
      owns the popover. It renders the FIELD only; the element around it stays the template's
      (`design.md` D1).
- [x] 1.2 `libs/resume-templates` — the popover carries two inputs, the text and the address,
      writing `links[i].label` and `links[i].url`. It edits the ENTRY, never a format (D3) — the
      rail's `href` control is untouched and keeps applying a format to arbitrary selected text.
- [x] 1.2a `libs/resume-templates` — the inputs write to the fields' own Craft nodes by id via
      `useEditor().actions.setProp`, NOT through `onEditsChange` (D6). The save path rebuilds the
      overlay from node props, so a `set` written any other way is dropped by the next save.
- [x] 1.2b `libs/resume-templates` — the address node stays mounted whether or not the popover is
      open, since an unmounted node is not collected on save. Toggle visibility, never mounting.
- [x] 1.3 `libs/resume-templates` — the popover is `position: absolute`,
      `contentEditable={false}`, `data-chrome`, and `display: none` in print: the contract
      `SpaceHandle` and `EntryOverlay` already meet (D2).
- [x] 1.4 `libs/resume-templates` — reuse the dismiss behaviour rather than writing a third copy of
      outside-click-and-Escape; `apps/web/src/ui/useDismiss.ts` is the app's, so this needs its own
      or a shared home. Decide once, here, and say which in the file.

## 2. The add control stops occupying the line (libs/resume-templates)

- [x] 2.1 `libs/resume-templates` — `Collection` takes `emptyAdd`, and an INLINE collection draws
      an empty field with a placeholder instead of a block button. Marking the block control
      `data-chrome` was never enough — chrome that sits in the flow still moves the document, and a
      `<div>` inside a `<p>` is invalid nesting a browser resolves by closing the paragraph, which
      is why it appeared on a line of its own below the contact row.
- [x] 2.2 `libs/resume-templates` — the block control is unchanged where the reasoning holds, so a
      section-level add still sits on its own line. A narrowing, not a replacement.
- [x] 2.3 `libs/resume-templates` — Harvard's links pass `emptyAdd="inline"`.
- [ ] 2.4 `libs/resume-templates` — **the same defect one level up, found by this change and not
      fixed.** Every template builds its contact row as
      `CONTACT_FIELDS.filter((f) => authoring || resume.contact[f])`, so the editor renders empty
      optional fields the preview does not: three items in Harvard's contact line against one. An
      empty optional field should render in BOTH states and be drawn as a placeholder only in the
      editor — which is already how `education.location` behaves. `LinkField.spec.tsx` carries an
      `it.todo` naming it.

## 3. Every template uses it

- [x] 3.1 `libs/resume-templates` — Harvard: swap the inline `EditableText` for `LinkField`,
      keeping the contact line's placement and its `Collection`.
- [x] 3.2 `libs/resume-templates` — Cobalt, Executive, Meridian: replace `resume.links.map(...)`
      with a `Collection` of `LinkField`, so all three gain add and remove (D4).
- [x] 3.3 `libs/resume-templates` — those three bind to `label ?? url` instead of `url`, so a
      résumé keeps its labels across a template change. This changes what they print, which is the
      intent.
- [x] 3.4 `libs/resume-templates` — the websites section must still be omitted when there are no
      links AND the document is read-only, so the preview and the export are unchanged for a
      résumé with none.

## 4. Tests

- [x] 4.1 `libs/resume-templates` — the layout invariant, per template: the same résumé rendered
      for editing and for reading yields DOMs that differ only by elements carrying `data-chrome`
      (D5). Scoped to Craft's `enabled` state; the authoring-context case is 2.4 and is an
      `it.todo`.
- [x] 4.1a `libs/resume-templates` — the assertion that stripping chrome CANNOT make: an inline
      empty state renders a field and not a block, and the contact paragraph contains no block
      element. The first version of 4.1 passed while the dashed button was on screen, because it
      strips `[data-chrome]` before comparing and the button carried it.
- [x] 4.2 `libs/resume-templates` — every template offers an add control for a résumé with no
      links, and renders `label` in preference to `url`.
- [x] 4.3 `libs/resume-templates` — the popover writes the entry: typing in either field reaches
      the NODE the save collects, not merely the input. Includes the anchor following a changed
      address, which is what makes the link followable in the exported file.
- [x] 4.4 `libs/resume-templates` — extend `collections.spec.tsx`'s print assertions to the new
      chrome.

## 5. Close it out

- [x] 5.1 `nx affected -t lint typecheck test build` green, and `nx format:check`.
- [ ] 5.2 Confirm by eye that a link's popover opens over the document without moving it — the one
      part of "pixel perfect" a test asserts by proxy rather than measures.
- [x] 5.3 `openspec validate shared-link-field --strict`.
