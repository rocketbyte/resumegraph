# Design — template-layouts

## The tree

```yaml
layout: # the page, top to bottom
  - row: # side by side: a header band
      - stack:
          [name, headline, { contact: [phone, email, location], links: true }]
        class: identity
      - avatar
    tag: header
    class: head-block
    block: true
  - row: # any number of columns
      - { stack: [summary, experience], class: main, span: 2 }
      - {
          stack: [{ section: skills, keywords: true }, courses],
          tag: aside,
          width: 32%,
        }
    class: body
    gap: 16pt
```

The way a node is written decides its kind:

- a bare word is a header part or a section with its defaults;
- a map's key (`row`, `stack`, `contact`, `section`, a part name) names it.

Before validation the node is given an explicit `kind`, so the schema can discriminate on it and an
error names the exact field (`layout.1.children.0.fields.1`), not "invalid union".

## Styling

Each container's options become custom properties: `span` → `--tpl-grow`, `width` → `--tpl-grow:
0; --tpl-shrink: 0; --tpl-basis`, `gap` → `--tpl-gap`, and `vars` are passed through. They are
applied by `kit/layout.css`, inside `:where()`:

- a row is `display: flex` with that gap;
- a sized column flexes by the variables;
- a stack adds nothing unless it asks for a gap, so margins between its children collapse as
  they always have.

A template that wants a grid says `display: grid` in its own class, and that wins, which is how
Double Column keeps its `60fr 40fr` grid unchanged.

Inline declarations were rejected: a template's stylesheet could then only override them with
`!important`.

## Pagination

`PagedSheet` breaks content per **flow**, and a push in one flow moves nothing in another (see
`pagination.ts`). The format guarantees the arrangements this model handles:

- **Flows.** A row that holds sections marks each of its columns `data-flow`, at any depth.
- **Columns.** Each child of such a row is a container, because that is where the mark goes.
- **Rows last.** Such a row is the last thing holding sections in its parent. Anything after it
  would sit below columns of unknown height, and pushes inside them would not move it.
- **No sections in blocks.** A `block` never holds sections: their entries are blocks, and blocks
  do not nest.

Known limit: content above a row of sections is assumed to fit on the first page. That holds for
every arrangement in the catalog (a header, at most a summary). Lifting it means teaching the
planner that a nested flow starts at its parent's offset. That is a pagination change, not a format
change, and it is left to its own change.
