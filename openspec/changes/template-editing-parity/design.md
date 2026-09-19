# template-editing-parity — Design

## 1. Capabilities are components, placement is the template's

A template decides where things sit and what they look like, and nothing else. It does not decide
whether a section has a rail or whether a skills group can be removed.

`DocumentSection` exists because a hook cannot be called behind the "render only when non-empty"
condition every template uses. Harvard worked around this by declaring five hooks up front. A
component calls the hook itself, so no template can forget one.

## 2. The space is added, never swapped in

Each stylesheet adds `var(--tpl-space-height, 0px)` to the margin that already sets its rhythm.

- **Executive** spaced its sections with a bottom margin. That margin collapses with a recorded top
  margin, so the rhythm moves to a top margin between sections. The last section keeps its bottom
  margin, so the page is unchanged.
- **First entries** in Executive, Meridian and Cobalt had no top margin and relied on the heading's
  bottom margin. The heading's figure is restated on the entry, so that collapsing takes
  `heading + space`.
- This was measured in a browser: the positions of every block match the previous stylesheets
  exactly with no space recorded. An entry given N steps moves by exactly N units.

## 3. Rails in a right-hand column

A rail sits outside the page's left edge by default. A column against the right edge (Meridian's
aside, Cobalt's main column) sets `--tpl-rail-right: auto` and `--tpl-rail-left`, which puts its
rails in the right margin instead of over the neighbouring column. `paged.css` bleeds the flow on
both sides so the page mask does not clip them.

## 4. Skills in templates that print no category

Executive, Meridian and Cobalt print a group's bullets without its category, and they print
Languages separately. The whole `skills` array is one collection there too, so indices and paths
match Harvard's — but a group is **not drawn as a container**.

It was, briefly, and it was wrong twice. On the page it put a row of unlabelled boxes down the
section, matching nothing a reader can see. In Executive it was also unsound: the groups sat
inside a CSS multi-column flow, so a group spanning a column break was fragmented — and a
fragmented box can hold neither an outline nor a rail. The pill was drawn inside the page between
the columns, and the outline changed shape as the columns rebalanced.

So where the category is not printed, the SKILLS are the editable things: the bullet list edits,
adds and removes them, and the empty section's add mints a group with no category for the first
one to land in. The Languages group renders nothing and keeps its own section.

## 5. The contract is tested once, over the registry

The per-template specs keep their appearance and ATS assertions.
`templates/conformance.spec.tsx` asserts the shared contract for every entry in
`TEMPLATE_RENDERERS`:

- section rails;
- the space control on hover;
- skills groups as items;
- contact fields offered while authoring;
- stylesheets that add the space.

Registering a template enrols it. The Harvard-only margin assertion in `spacing.spec.ts` is
removed, because this spec replaces it.
