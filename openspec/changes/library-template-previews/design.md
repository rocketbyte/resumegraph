# Design — library-template-previews

## D1. Why `template_id` is a summary field and resume text is not

The listing's PII rule is not "carry as little as possible" — it is that a list
SHALL NOT widen exposure of the candidate's personal data. `RunSummarySchema`
already carries `target_role`, two match scores and a status, and the comment
above it records the test each field passed: the score was admitted because it
is "one more integer".

`template_id` passes the same test and for a stronger reason. It is one of four
literal values, it describes how a document is presented rather than anything
about the person, and it is the same value the owner picked in a chooser. Two
users with the same template share a field value; nothing about either is
learnable from it.

Resume text fails the test outright, which is why the miniature draws a shape.
The moment the list carries a name or a bullet, every listing response becomes
a document disclosure, `listByOwner` stops being a projection, and the change
needs a retention and deletion story. Drawing the template's silhouette gets the
candidate what they actually need from a list — *which of these is which* — at
no privacy cost at all.

## D2. Reuse `TEMPLATE_THUMBS`; do not draw a second set

`apps/web/src/features/template/thumbnails.ts` is a `Record<TemplateId,
ComponentType>` and its comment already argues the case for being separate from
`registry.ts`: the map carries Craft.js documents and resolvers, so importing it
to draw a small picture would pull the editing machinery into any screen that
wants one. That property is exactly what the library card needs — a miniature it
can render without standing up an `<Editor>`.

So the card imports `TEMPLATE_THUMBS` and nothing else from the template
feature. Consequences worth stating:

- **A card and the chooser cannot disagree.** They render the same component.
  A restyled template updates both, or neither.
- **The totality is already enforced.** `Record<TemplateId, …>` fails to compile
  when a catalog entry has no miniature, so this change adds no obligation that
  could be forgotten.
- **No new stylesheet.** `thumbnails.css` is already imported by each thumb.

The rejected alternative — a library-local drawing — is how two templates once
shipped sharing one generic picture, which is the bug `thumbnails.ts` was
written to end.

## D3. The fallback is the default template, not an empty frame

A resume with no `presentation` has never been opened in the designer. It is not
undesigned: it renders through the catalog's default whenever anyone views or
exports it. A blank card would therefore be showing something that does not
exist, and would read as "this resume is broken" rather than "this one has not
been customised".

So `template_id ?? DEFAULT_TEMPLATE_ID`. The card shows what the document would
print as today, which is the honest answer and also the useful one.

This also settles the version-skew case for free: a newer client talking to a
server that does not send the field takes the same branch, rather than needing a
second, untested rendering path.

## D4. Page shape, and what "smaller" is measured against

The preview goes from `aspect-ratio: 3 / 4` to the `8.5 / 11` that `.thumb`
already sets, because `.thumb` sets it and its comment gives the reason: "a page
that is not page-shaped is the one detail that reads as wrong."

The card shrinks by making the grid's track narrower rather than by scaling a
card down. Three things move together:

- the grid's minimum track, so more cards fit a row before wrapping;
- the title and meta drop one type step, so a two-line role still fits;
- the paddings drop one space step.

What does NOT move is the score badge, the status pill and the action button.
They are the card's only interactive and only load-bearing elements; a library
that is easier to scan and harder to click has not been improved. The action
keeps its `--sm` size, which is already the smallest the button scale offers.

## D5. Where the miniature's colours come from

`thumbnails.css` paints paper colours in both themes on purpose — "a miniature
is showing a printed page, and a thumbnail that goes dark in dark mode is showing
something else." That rule is inherited, not re-decided here.

It does mean a white page sits on a dark card in dark mode. That is correct and
is what the chooser already looks like; the card's frame and its hairline are
what separate them, which is the job `--color-border` already does.
