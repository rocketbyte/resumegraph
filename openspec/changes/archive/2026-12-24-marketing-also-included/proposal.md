# marketing-also-included

## Why

The page sells matching, and it should: that is the product's edge, and the hero tells one story
about it. But three things a candidate gets after the match are nearly invisible. The cover letter
appears in one FAQ answer, translation only inside the plan cards, and editing, templates and PDF
export in passing. A reader deciding whether the price is worth it cannot see most of what it buys.

Putting them in the hero was considered and rejected: more scenes push the payoff later in a loop
visitors watch for seconds, and a feature list reads as a tool where one story reads as a
solution. They belong below the fold, for a reader already sold on matching.

## What Changes

- A new band, **"More than the resume." / "Más que el currículum."**, between the template
  gallery and the pricing: three cards, each a small decorative mock above one sentence.
  - **Cover letter** — written from the matched resume and the same answers. Its mock quotes the
    hero's accountant, so the band reads as the next page of that story.
  - **Translation** — the language count and the names shown are read from
    `TRANSLATION_LANGUAGES` in `libs/core`; switching back to the original costs nothing until
    it is edited.
  - **Edit, template, PDF** — on every plan, the free one included (as the FAQ states).
- Nothing here promises a hiring outcome, and nothing quotes a price or an allowance.

## Capabilities

### Modified Capabilities

- `marketing-site`: the page presents what comes after a matched resume.

## Impact

- `apps/marketing`: `content.ts`, `content.es.ts`, `locale.ts` (`SiteCopy.included`),
  `render.ts` (`renderIncluded`), `vite.config.mts`, both `index.html`, `site.css`,
  `render.spec.ts` (page order; language count from the catalog).
- Depends on `marketing-hero-demo` (#102), whose requirement text this delta extends.
- No adapter, port or endpoint. **Zero LLM spend. No PII**: every name and line is invented.
