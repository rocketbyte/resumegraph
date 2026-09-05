# library-template-previews

## Why

The Resumes list draws a placeholder where the document should be. Every card
shows the same four grey bars on a tinted rectangle — a stand-in written when
the design called for a rasterized thumbnail that needed a render service
(`template-gallery-export`, #21) nobody had built yet. Its own comment says so.

Three things have changed since.

1. **The product now has four visibly different templates.** Harvard, Executive,
   Meridian and Cobalt are not restyles of one layout — a centred single column,
   a navy band with a monogram, a two-column crown, a cobalt rule. A candidate
   who has designed three resumes cannot tell them apart in the list that is
   supposed to be how they find one.

2. **The miniatures already exist.** `TEMPLATE_THUMBS` draws one per template
   for the template chooser: page-shaped, box-only, no image and no asset to
   load. The list is drawing a worse picture than the app already owns.

3. **The marketing site shows filled résumé panels on the landing page.** A
   visitor is shown documents; the same person, signed in, is shown grey bars.

The one thing missing is that a summary does not say which template its resume
uses. `GET /runs/:id` carries `presentation.template_id`; `GET /runs` does not,
so the list cannot draw the right miniature even though the drawing is there.

## What Changes

- **`GET /runs` summaries carry `template_id`.** One optional field, a four-value
  enum from the existing `TemplateIdSchema`, projected in `toRunSummary` from the
  presentation the owner already chose. Absent for a resume nobody has designed.

- **A document card shows its resume's own template miniature**, replacing the
  four grey bars. `TEMPLATE_THUMBS` is reused as-is — the same drawings the
  chooser shows, so a candidate recognises the card as the template they picked.

- **A resume with no chosen template shows the default's miniature**, not a
  blank frame. Every resume renders through a template whether or not its owner
  has opened the designer; the card shows what it would print as.

- **The whole card opens the resume**, replacing the `Open` button in its
  corner. The card already lifted on hover and already carried
  `cursor: pointer`, so it looked pressable everywhere and worked in one small
  rectangle. `Continue` goes with it: a `<Link>` inside a `<Link>` is invalid
  markup, and the amber `Interview pending` status already says which of the two
  destinations a card has. The routing itself is untouched — an unfinished
  interview still targets the interview, never an empty document.

- **The cards get smaller.** The preview is page-shaped (8.5/11) rather than
  3/4, the grid packs more per row, and the type and padding come down a step.
  A library is for finding one of many, so more of them on a screen is the
  feature; a card the size of the current one is a detail view laid out in a
  grid.

## Non-goals

- **Not the candidate's actual résumé content.** The miniature is a drawing of
  the template's SHAPE — the rule `TEMPLATE_THUMBS` already states — not a
  rendering of anybody's name, roles or bullets. Real content in the list is the
  option this change explicitly does not take; see the PII impact below.

- **Not the render service.** No rasterization, no image, no export pipeline,
  no `template-gallery-export` (#21) dependency. The miniatures are boxes and
  cost one stylesheet between all four.

- **Not new miniatures.** This change draws nothing. If a fifth template lands
  without a thumb, `Record<TemplateId, …>` in `thumbnails.ts` already makes that
  a type error.

- **Not the cover-letter list.** Its cards share no component with these.

## Impact

- **PII: unchanged, and deliberately so.** `template_id` is a four-value enum
  describing presentation, not the candidate — the same argument that admitted
  the match score ("one more integer"). The listing carries no resume text, no
  interview answers and no edit values, and the spec requirement that says so is
  reasserted rather than relaxed. **No retention or delete impact**: the field is
  a projection of `presentation.template_id`, which is already stored on the run
  and already deleted with it.

  The rejected alternative is the one that would have had an impact: rendering
  the real document would have put resume text into every listing response, and
  is why this change draws shapes instead.

- **Cost: zero.** No LLM call, no model, no new request. The field rides in a
  response the client already makes.

- **Contract: additive and optional.** An older client parses the response
  unchanged; a newer client against an older server sees `template_id` absent
  and falls back to the default miniature, which is the same path a resume
  nobody has designed takes.

- **Adapters:** `RunStore.listByOwner` implementations project one more field
  through the shared `toRunSummary` helper, so no adapter grows logic of its own.

- **Owners:** `runs-api` (the summary shape) and `resume-library` (the card).
  Both are MODIFIED; this change introduces no capability.
