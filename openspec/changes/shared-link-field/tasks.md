## 1. The shared field (libs/resume-templates)

- [ ] 1.1 `libs/resume-templates` — add `LinkField` under `nodes/`: takes the entry and its path,
      renders `EditableText` bound to `links[i].label` with `href={item.url || undefined}`, and
      owns the popover. It renders the FIELD only; the element around it stays the template's
      (`design.md` D1).
- [ ] 1.2 `libs/resume-templates` — the popover carries two inputs, the text and the address,
      writing `links[i].label` and `links[i].url`. It edits the ENTRY, never a format (D3) — the
      rail's `href` control is untouched and keeps applying a format to arbitrary selected text.
- [ ] 1.2a `libs/resume-templates` — the inputs write to the fields' own Craft nodes by id via
      `useEditor().actions.setProp`, NOT through `onEditsChange` (D6). The save path rebuilds the
      overlay from node props, so a `set` written any other way is dropped by the next save.
- [ ] 1.2b `libs/resume-templates` — the address node stays mounted whether or not the popover is
      open, since an unmounted node is not collected on save. Toggle visibility, never mounting.
- [ ] 1.3 `libs/resume-templates` — the popover is `position: absolute`,
      `contentEditable={false}`, `data-chrome`, and `display: none` in print: the contract
      `SpaceHandle` and `EntryOverlay` already meet (D2).
- [ ] 1.4 `libs/resume-templates` — reuse the dismiss behaviour rather than writing a third copy of
      outside-click-and-Escape; `apps/web/src/ui/useDismiss.ts` is the app's, so this needs its own
      or a shared home. Decide once, here, and say which in the file.

## 2. The add control stops occupying the line (libs/resume-templates)

- [ ] 2.1 `libs/resume-templates` — `.tpl-collection__add` becomes chrome for an INLINE collection.
      Its comment currently argues it can be in-flow because "a template omits a section it has no
      data for, so there is no line below it to push" — true of a section, false of Harvard's
      contact line, where it sits between the phone number and the end of the line (D2).
- [ ] 2.2 `libs/resume-templates` — keep the in-flow control where the reasoning holds, so a
      section-level add is unchanged. This is a narrowing, not a replacement.

## 3. Every template uses it

- [ ] 3.1 `libs/resume-templates` — Harvard: swap the inline `EditableText` for `LinkField`,
      keeping the contact line's placement and its `Collection`.
- [ ] 3.2 `libs/resume-templates` — Cobalt, Executive, Meridian: replace `resume.links.map(...)`
      with a `Collection` of `LinkField`, so all three gain add and remove (D4).
- [ ] 3.3 `libs/resume-templates` — those three bind to `label ?? url` instead of `url`, so a
      résumé keeps its labels across a template change. This changes what they print, which is the
      intent.
- [ ] 3.4 `libs/resume-templates` — the websites section must still be omitted when there are no
      links AND the document is read-only, so the preview and the export are unchanged for a
      résumé with none.

## 4. Tests

- [ ] 4.1 `libs/resume-templates` — the layout invariant, per template: the same résumé rendered
      for editing and for reading yields DOMs that differ only by elements carrying `data-chrome`
      (D5). This is the "pixel perfect" requirement, and it catches any future control, not only
      these.
- [ ] 4.2 `libs/resume-templates` — every template offers an add control for a résumé with no
      links, and renders `label` in preference to `url`.
- [ ] 4.3 `libs/resume-templates` — the popover writes the entry: changing either field updates
      `links[i]` and not a format.
- [ ] 4.4 `libs/resume-templates` — extend `collections.spec.tsx`'s print assertions to the new
      chrome.

## 5. Close it out

- [ ] 5.1 `nx affected -t lint typecheck test build` green, and `nx format:check`.
- [ ] 5.2 Confirm by eye that a link's popover opens over the document without moving it — the one
      part of "pixel perfect" a test asserts by proxy rather than measures.
- [ ] 5.3 `openspec validate shared-link-field --strict`.
