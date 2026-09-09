# Design — shared-link-field

## D1. One field, four placements

The shared piece is what a link IS — text the document shows, an address it
points at, and the way both are edited. Where a link SITS is a template's own
decision and stays one: Harvard keeps its links inline in the contact line, and
Cobalt, Executive and Meridian keep their "Websites, Portfolios, Profiles"
section.

So the component takes the entry and its path and renders the field; the
template decides the element around it. That is the same split
`useSpaceSlot` already uses — `rootProps` for the host, `handle` for the
control — and it is why a template can adopt this without adopting a layout.

The rejected alternative is a component that renders its own `<li>` or `<span>`.
It would have made the four templates agree by making three of them wrong: the
contact line is a run of inline items separated by CSS, and a list item in it is
a different document.

## D2. The editor's DOM is the document's DOM, plus nothing that takes space

This is the requirement the change exists to meet, and it is the one that is
easy to satisfy loosely and hard to satisfy exactly.

Every control this feature adds is:

- `position: absolute`, so it contributes no width and no height;
- `contentEditable={false}`, so it is not part of the text being edited;
- `data-chrome`, which is how the paginator and the export already know what is
  not the document;
- `display: none` in print.

That is not a new contract. `SpaceHandle` meets it, `EntryOverlay` meets it, and
`spacing.css` states the reasoning at length: a wrapper element "is present in
the editor and absent from the preview, so the same document measured
differently in the two". What is new is that the LINK controls now meet it too.

The one place that was not meeting it is the add control. `collection.css` calls
`.tpl-collection__add` "the one in-flow control in the whole feature, and it can
be: a template omits a section it has no data for, so there is no line below it
to push." That argument is sound for a section — Education with no entries draws
nothing, so a button in its place pushes nothing. It is not sound for Harvard,
where the collection is inline in the contact paragraph and the button sits
between the phone number and the end of the line. In the editor that line is
longer, and can wrap, where the preview's does not.

So the add control for a link is chrome like everything else, and the in-flow
version stays only where the reasoning that justified it actually holds.

## D3. The popover edits the DOCUMENT, not a format

Two inputs: the text and the address. They write `links[i].label` and
`links[i].url` — the entry itself, which is what the export reads.

Not a format. The rail's link control sets `format.href` on whatever text is
selected, which is a genuinely different capability — it makes a phrase in a
bullet point clickable — and it stays. `EditableText` already prefers the
entry's own address over a format for exactly this reason: "a `links[]` entry IS
the address for that field, and a format that disagreed with it would be two
answers to one question."

What goes away is having to look at a label on the page while reading its
address out of a panel on the other side of the screen.

## D4. Labels, everywhere

Cobalt, Executive and Meridian bind the field's value to `link.url`, so the URL
is the visible text and the label is unreachable. They move to `label ?? url` —
the fallback Harvard already uses, so a link with no label still shows its
address and nothing renders blank.

This changes what those three templates print. That is the intent: a résumé that
moves between templates should not lose its labels, and a printed
`https://www.linkedin.com/in/…` is worse than `LinkedIn` on a document whose
whole job is to be read by a person in six seconds.

## D5. How "pixel perfect" is checked

By assertion, because it cannot be measured here: jsdom lays nothing out, so
there is no box to compare. What IS checkable is the property that produces it —
every element the editor adds around a link is chrome.

The test renders a link in an authoring context and in a read-only one, and
asserts the two DOMs differ only by elements carrying `data-chrome`. That
catches the failure that actually happened — an element added to the flow — and
it catches it for any future control, not just the ones this change adds.

`collections.spec.tsx` already asserts the print rules hide the chrome; that
stays, and the new controls are added to it.

## D6. The popover writes through Craft nodes, not through the overlay

Found while implementing, and it decides the component's shape.

There is a generic write channel on the authoring context — `liveEdits()` and
`onEditsChange()` — and it is the obvious way for a popover to store a value.
It is the wrong one, and silently so. The save path does not persist the overlay
it is handed; it **rebuilds** it:

    editsFromNodes(nodes, base, structural)
      -> presentationEdits(base, valuesFromNodes(nodes), structural)

`valuesFromNodes` walks the Craft tree and collects every node carrying a `path`
prop. `presentationEdits` then derives the `set` edits from THAT map, and drops
everything else — `structural` is filtered to its non-`set` operations, so a
`set` written directly through `onEditsChange` survives until the next save and
then disappears. A candidate would type an address, watch it appear, and lose it
when the document saved itself.

`onEditsChange` is therefore for STRUCTURE — appends, removals, orderings, the
things node props cannot express. A field's value lives in a node or it does not
live.

So both of a link's fields are Craft nodes carrying their paths, and the
popover's inputs are plain controlled inputs that write to those nodes by id
through `useEditor().actions.setProp`. Consequences worth stating:

- The visible text stays the node it already is in Harvard, which is what keeps
  it pixel-identical to the preview: `EditableText` is documented as "the same
  box, edited or not", and this change does not have to re-earn that.
- The popover cannot own a second node for the same path. Two nodes carrying
  `links.0.label` would both be collected and the later one would win, which is
  a race rather than a design. The popover writes to the field's own node.
- The address node has to exist in the tree whether or not the popover is open,
  or its value is not collected on save. It is mounted inside the popover
  container, which is chrome and takes no space, and the container's visibility
  is toggled rather than its mounting.
