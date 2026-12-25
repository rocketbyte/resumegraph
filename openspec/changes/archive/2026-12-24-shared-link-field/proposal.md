# shared-link-field

## Why

A resume's links are the one field the four templates each solved differently,
and three of the four solved it by leaving it out.

- **Harvard** renders `links` as a `Collection` inline in the contact line. It
  shows `label ?? url`, addresses it from `href`, and gets add / remove /
  reorder — including an in-flow `+ Add link` — from the collection.
- **Cobalt, Executive and Meridian** render `resume.links.map(...)` into a
  "Websites, Portfolios, Profiles" section. There is no collection, so there is
  **no way to add a link at all**: the section is behind
  `{resume.links.length > 0 && …}`, so a candidate whose writer produced none
  sees nothing, and has nothing to press. They also edit the **URL as the
  visible text**, so the document prints `https://linkedin.com/in/…` where
  Harvard prints `LinkedIn`.

So the same resume, moved between two templates, loses its labels — and moved
to any of three, loses the ability to gain a link.

There is a second defect, and it is the one that is hardest to see. Harvard's
add control sits **in the flow of the contact paragraph**. It is a real element
in the editor and absent from the preview and the export, so the contact line
sits somewhere different in the editor than in the file. Everything else in this
feature is built the other way round on purpose — `SpaceHandle` and
`EntryOverlay` are absolutely positioned chrome precisely so that "a control
must not change what the document is" — and `collection.css` names the add
control as the deliberate exception, on the reasoning that a section a template
omits has "no line below it to push". That reasoning is true of a section. It is
not true of a control sitting inside a line of the header.

## What Changes

- **One link field, used by every template.** A shared component owns what a
  link IS — visible text plus an address — so the four templates stop each
  having an opinion. Where it sits stays the template's business: Harvard keeps
  it inline in the contact line, the other three keep their websites section.

- **The address is edited in a popover on the field itself**, with two inputs:
  the text the document shows and the address it points at. Clicking the link
  text opens it. It replaces reading the URL out of the rail while looking at a
  label on the page — two places for one fact.

- **Every template gets add and remove**, because every template now uses the
  collection the shared field is built on. A resume that arrives with no links
  can gain one in any of the four.

- **Labels everywhere.** The three URL-as-text templates render `label ?? url`,
  so a resume keeps its labels when it changes template.

- **No control costs the document a pixel.** The popover, the add affordance and
  every other part of the editing chrome are absolutely positioned,
  `contentEditable={false}`, `data-chrome`, and hidden in print — so the DOM the
  editor lays out is the DOM the preview and the export lay out, plus elements
  that take no space. This is asserted, not intended: see the design.

## Non-goals

- **Not a new link model.** `links[]` already carries `label` and `url` and is
  already validated in `libs/core`. Nothing about the stored shape changes, so
  no migration and no export change.

- **Not the rail's link control.** That applies a link FORMAT to arbitrary
  selected text, which is a different capability from a `links[]` entry, and it
  keeps working exactly as it does. The popover owns entries; the rail owns
  formats.

- **Not a link picker.** No suggesting LinkedIn, no fetching a title, no
  validating that an address resolves. `isSafeLinkTarget` already refuses a
  `javascript:` URL and that remains the whole of the checking.

- **Not a redesign of where links sit.** Moving Harvard's links into a section,
  or the others' into their header, is a template decision and not this change.

## Impact

- **PII: none beyond what is already stored.** A link's label and address are
  resume content, already in `links[]`, already exported. No new field, no new
  storage, no retention or delete impact.

- **Cost: zero.** No model call. Nothing here reaches the API except the
  existing overlay save.

- **Export: unchanged by construction.** The chrome is print-hidden and takes no
  layout, and `EditableText` already emits `<a href>` in the unselected state —
  which is what makes a link followable in the exported PDF. The three
  URL-as-text templates will print their labels rather than their addresses,
  which is the point rather than a side effect.

- **Owners:** `template-editing` (the field and its popover) and
  `template-rendering` (every template offers links, with labels). This change
  MODIFIES both; it introduces no capability.
