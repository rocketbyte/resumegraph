# compact-template-rail

## Why

The rail was designed for a catalog of one and now holds two, which is the first
time its cost is visible. Each card draws a full-height sheet miniature at
`8.5 / 11`, and at the rail's 15rem width that is roughly a **19rem-tall picture
per template**. Two templates push the description and the ATS guarantees off the
first screen entirely — so the block that exists to say _what you just picked_ is
the one thing a candidate has to scroll to reach.

The miniature is also the same drawing for both templates. It was traced from
Harvard — a centred name block, a rule, lines — and Executive reuses it
unchanged. So the control whose stated job is telling the templates apart at a
glance currently shows two identical pictures with different words underneath,
and the words are the only signal. That is worse than no picture: it asserts a
sameness that is false.

Both problems come from the same place — the card is scaled and drawn as if the
rail were a gallery. It is not. It is a **picker in a sidebar**, next to the
document it changes.

## What Changes

- **Each template draws its own miniature.** Harvard's is a centred name block
  over ruled sections; Executive's is a navy band with a monogram over a
  two-column body. They are recognisably the documents they stand for, so the
  cards are told apart by looking rather than by reading.

- **The cards go two-up and shrink.** The chooser becomes a grid of small
  thumbnails instead of a column of page-sized ones, and the rail narrows. Two
  templates occupy about **a fifth** of the height they do now, and the
  description and guarantees are on screen without scrolling.

- **The page size leaves the card and joins the description.** Every template in
  the catalog is US Letter, so printing it on each card distinguishes nothing and
  costs a line of text per card. It is a fact about the template you selected,
  and it moves to where the selected template is described.

- **The ATS guarantees become a disclosure, closed by default.** They are the
  longest block in the rail — up to five lines of small print — and by the rail's
  own reasoning they are read once and then never again. Closed, they are one
  row; opened, they are exactly what they are today. Nothing is removed, and the
  reassurance is still reachable at the moment a candidate wants it.

- **The rail gets a focused test.** It is currently only exercised through the
  whole editor route, which is why the identical-miniature defect survived
  review. Making the miniatures a separate module from the Craft.js renderers
  lets the chooser be rendered and asserted on its own.

## Non-goals

- **No change to what is offered, or how.** The served list, the operator
  configuration, the ordering, the badge and the catalog fallback are #31's and
  stay exactly as they are. This change is about how the rail _draws_ that list.

- **No change to the documents.** No template's rendered output moves by a pixel;
  the miniatures are new drawings beside the renderers, not derived from them.

- **No live preview of the candidate's own résumé in the card.** That means
  rendering the real document twice at thumbnail scale on every keystroke, which
  is the editor's whole performance budget spent on a 5rem picture. The
  miniatures are static representations of the template's shape.

- **No LLM call, no metering, no new endpoint, no stored-data change.**

## Capabilities

### Modified Capabilities

- `template-editing`: the chooser SHALL present templates as compact
  thumbnails that depict the template they stand for, and the ATS guarantees
  SHALL be disclosed on demand rather than always occupying the rail.

### Added Requirements

- `template-rendering`: each template SHALL supply its own miniature, so that the
  catalog cannot hold a template the chooser draws as something else.

## Impact

**Code**

- `apps/web/src/features/template/templates/harvard/HarvardThumb.tsx` and
  `templates/executive/ExecutiveThumb.tsx` — each template's miniature, in the
  template's own folder, beside the stylesheet whose look it depicts.
- `apps/web/src/features/template/thumbnails.ts` — the miniature map, keyed by
  `TemplateId`. Deliberately **not** in `registry.ts`: importing that pulls in
  both Craft.js documents, and the chooser has no business loading the editor's
  machinery to draw a 5rem picture.
- `apps/web/src/features/template/TemplateRail.tsx` — the compact chooser, the
  description with the page size, and the disclosure.
- `apps/web/src/features/template/designer.css` — the rail's measurements.
- `apps/web/src/features/template/TemplateRail.spec.tsx` — new.

**Contracts and data**

- None. No schema, endpoint, or stored-document shape changes; the rail consumes
  the same `OfferedTemplate` list it does today.

**Cost**

- **Zero LLM spend change.** Nothing here calls a model.

**PII**

- **None.** The rail renders the product's own catalog. No résumé text, no
  account identifier, and nothing owner-scoped passes through it — which is why
  it can be tested with no fixture beyond the catalog.

**Risk**

- **A template could be added with no miniature.** Prevented by construction: the
  map is `Record<TemplateId, …>`, so a catalog entry with no thumbnail fails the
  build, and a test asserts the map and the catalog name the same templates.
- **A disclosure can hide information a candidate needed.** It is labelled with
  what it contains, is a native disclosure so it is keyboard- and
  screen-reader-operable without help, and its content is unchanged when opened.
