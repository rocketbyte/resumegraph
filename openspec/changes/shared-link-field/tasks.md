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

## 5. What the first pass shipped, and what a candidate found

The feature was implemented and every test above passed, and pressing "Add links" on a real
résumé still did nothing at all. None of it was visible to the suite, which handed the
template an array of links rather than driving the overlay that produces one.

- [x] 5.1 `libs/core` — **the add was refused by a schema and skipped in silence.**
      `COLLECTIONS.links.item` was the writer's `LinkSchema`, whose `url` is `.min(1)`, so the
      blank link `mint()` produces did not parse. `collectionOrder` and `applyEdits` both SKIP an
      addition that does not parse — deliberately, so a stored overlay outliving its code cannot
      stop a résumé opening — so the append edit was written, saved, and drawn by nothing. Add
      `DraftLinkSchema`, the draft-tolerant schema every other collection already had, and use it
      for the item and in `PresentedResumeSchema`.
- [x] 5.2 `libs/core` — assert the RULE, not the instance: what an appendable collection mints,
      its own item schema accepts. The next collection to gain a required field fails identically
      and just as quietly.
- [x] 5.3 `libs/resume-templates` — **one press meant two things.** The link's text was an
      ordinary `EditableText`, so `mousedown` selected it into a `contenteditable` while the
      wrapper opened a popover over it — two live editors for one value, fighting over the
      keyboard. `EditableText` takes `readOnly`: it registers the field and draws its text, and
      refuses the caret. The press is now only a way into the panel.
- [x] 5.4 `libs/resume-templates` — the popover's inputs hold a DRAFT and an **Ok** sets it.
      Writing per keystroke put half-typed addresses (`https://li`) into the document and, at the
      end of the debounce, into storage; and there was nothing in the panel that said "I meant
      this". Escape and an outside press discard. Ok is refused while both halves are blank.
- [x] 5.5 `libs/resume-templates` — the guidance is the field's own default
      (`PLACEHOLDERS['label']`), not each template's to remember. Three of the four passed none,
      so a blank link there was an empty inline span: no text, no width, nothing to press.
- [x] 5.6 `libs/resume-templates` — the hovered link takes a POINTER. `template-node.css` gives
      every hovered field `cursor: text`, which is a promise the click no longer keeps.
- [x] 5.7 `libs/resume-templates` — **a link could not be selected, so it could not be removed.**
      An item's root carries `onClick: select(id)`, which is how every collection reveals the entry
      toolbar that holds remove and reorder; the link swallowed the press with `stopPropagation`,
      so a link was the one entry in the document that could never be got rid of. The press now
      only refuses the CARET. The panel edits the link, the toolbar acts on the entry.
- [x] 5.8 `libs/resume-templates` — **a blank link is an absence in a document being read.**
      `renderText` already omits an unfilled entry from the text export; `CollectionItems` now
      omits one from the rendered page. It has to be a filter rather than a style: Harvard draws
      the separator with an adjacent-sibling `::before`, so blank links printed a run of bare `|`
      bars in the preview, on paper and in the exported file.
- [x] 5.9 `libs/resume-templates` — **`<div>` inside `<p>`, reintroduced from underneath.** Task
      2.1 fixed this for the add control; a collection of two or more items mounts `DndContext`,
      which put a dead marker `<div>` of ours and two hidden `<div>`s of the library's inside the
      contact paragraph. A browser closes the paragraph at the first one, so a contact line with
      two links came apart on screen. The marker is deleted — nothing read it — and the library's
      go to `document.body` through its own `accessibility.container`.
- [x] 5.10 `libs/resume-templates` — **the popover opened on a PROPERTY where it should open on
      an ACT.** "This link has no text and no address" was taken as "the candidate just added
      this", on the reasoning that only `collection.add()` mints a blank pair. True of one press,
      false of a document: a résumé carrying blank links drew one panel per link, stacked over the
      page, at every render. The collection knows the act and nothing downstream does, so
      `SectionCollectionHandle` answers `justAdded(index)` from the ref its own `insert` minted,
      `EntryRenderProps` carries it, and the panel opens on that alone.
- [x] 5.11 `libs/resume-templates` — **one link is one component; the collection owns the list.**
      `EntryRenderProps.onAdd` and the `+` past the end of every link are gone, and with them task
      1.x's premise. That control existed because "a collection inside a line has nowhere to put
      one of its own once it has items" — untrue: the entry toolbar is where every other
      collection puts add, remove and reorder, and it was unreachable on a link only because the
      press that selects an entry was being swallowed (5.7). One add control now, the empty
      state's inline field, and the toolbar thereafter. `LinkField` renders a link and nothing
      about lists of them.
- [x] 5.12 `libs/core` + `apps/web` — **an addition nobody typed into does not survive a reload.**
      The blank entries this defect wrote were not only invisible, they were PERMANENT: one per
      press, stored in `presentation.edits` for the life of the document. `withoutUnfilledAdditions`
      drops them — with any `drop` naming one, and their slots in any ordering — and
      `useDesignerState` applies it at the one point a stored overlay is adopted. Not in the
      projection, which would delete the entry the candidate has this second pressed add for, and
      not in the save, which would race their typing. `savedEdits` keeps what the server has, so
      the pruning reads as an unsaved change and the next write persists it.
- [x] 5.13 `libs/resume-templates` — **the entry ring reached over its neighbours.** `[data-entry]`
      insets its dashed outline 24px each side, on the stated reasoning that "sideways there is a
      page margin to spend and nothing to collide with" — true of a block entry, false of one
      sitting INSIDE a line, which has the phone number on its left and the next link on its
      right. How much room the ring may take is a property of what the item is, and the domain
      already declares that as the collection's `shape`, so `data-entry` carries it and
      `collection.css` narrows the room for an inline one. Every existing rule matches on the
      attribute's presence, so naming it costs nothing, and the geometry still comes from the one
      rule that states it.
- [x] 5.14 `libs/resume-templates` — **the ring enclosed the separator, not just the link.**
      Narrowing the room (5.13) was necessary and not sufficient: Harvard draws the bar between
      contact details with `.tpl-harvard__contact-item + …::before`, so it sits INSIDE the item's
      box at its leading edge, and the ring wraps whichever element carries `itemProps`. The two
      are different things — the bar belongs to the LINE, the ring to the LINK — so Harvard now
      spreads `itemProps` on a span inside the contact item rather than on it. Renders in both
      states, so the two documents still differ by nothing.
- [x] 5.15 `libs/resume-templates` — the tests that could not see any of this: the add flow driven
      through a real overlay (`applyPresentation` over the edits the control writes), the text
      taking no caret, the draft discarded on dismissal, Ok writing both halves at once, a pressed
      link revealing its toolbar, a blank link drawing no item in a read document, the contact
      paragraph holding no block element in any state the editor can be in, and a page of blank
      links opening no panel at all — plus a `pressLink` helper that waits for the authoring chunk,
      because the read-only items are the Suspense fallback and a press that beats them selects
      nothing.

## 6. Close it out

- [x] 6.1 `nx affected -t lint typecheck test build` green, and `nx format:check`.
- [ ] 6.2 Confirm by eye that a link's popover opens over the document without moving it — the one
      part of "pixel perfect" a test asserts by proxy rather than measures. **Section 5 is what
      this step was for**: the feature was green and unusable, and only a candidate pressing the
      control found out.
- [x] 6.3 `openspec validate shared-link-field --strict`.
