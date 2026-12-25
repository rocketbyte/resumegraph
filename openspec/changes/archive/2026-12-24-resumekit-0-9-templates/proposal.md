## Why

The catalog had no template for several large fields: compliance and audit, customer service,
film and media, sustainability, project management, languages and travel, product design,
laboratory science, care work, and office administration. resumekit 0.9 adds ten templates
for them, each a distinct design with its own screening guarantees.

## What Changes

- Pin `@resumekit/schema`, `react`, `static` and `export` at 0.9.1.
- The ten new templates (Frame, Halo, Reel, Fern, Balance, Passport, Block, Lab, Haven, Fold)
  appear in the template choosers with a thumbnail and a picker preview each.
- Each has an English and a Spanish description, and its "what a screener sees" lines are
  translated (17 new lines).
- The picker previews are rendered from the package by `tools/template-previews`, from the
  existing invented sample resumes.
- The landing page's template gallery shows the ten new templates in both languages.

## Impact

- Modifies `template-rendering` (ADDED requirement below). Web: thumbnails, previews, messages,
  `core-text.ts`. API: the PDF bundle comes from `@resumekit/export` 0.9.1 as before.
- Marketing: the landing page gallery shows the ten, each with its own invented candidate in
  English and Spanish; gallery photographs regenerated as v4.
- No API contract, data model or PII change; nothing is retained or deleted differently.
