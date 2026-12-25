# marketing-examples-and-conversion

## Why

A review of eight leading resume products (Jobscan, Rezi, Kickresume, Resume.io, Enhancv,
Novoresume, Resume Worded, Huntr) found every one running the same content engine — "resume
example for [job]" and template pages — and most leading their hero with proof. We adopt the
tactics that are true of this product and none that are not: no user counts, ratings, "hired at"
logos, testimonials or outcome multipliers until they exist.

## What Changes

- **Comparison** in the proof band: Resume Graph vs a chatbot vs by hand, one fact per row.
- **Honesty up front**: the hero's facts add "Every line comes from your own experience" — a
  positive statement of the guarantee, not a refusal (the positioning note in `content.ts`).
- **Upload-first way in**: "Already have a resume? Upload it" beside the primary action, into
  the app's new-resume flow (`/resumes/new`), tagged `?from=hero-upload`.
- **`/llms.txt`**: a plain summary for AI answer engines — what it does, what it will not do,
  where the pages are. No prices (they change; the page renders them from the catalog).
- **Resume example pages**: one per catalog template per language (34) plus an index each —
  "Registered Nurse resume example", drawn in its real template, labelled invented, with the
  template's catalog description and ATS guarantees and "Use this template". Examples and
  template pages are one page, not two, to avoid thin duplicate content.
- **Generated, not copied**: the 34 detail pages are emitted at build from one shell per language
  (the existing articles are 14 identical copies of one file); the dev server serves the same.
- **The sitemap is generated** from `PAGE_PATHS`, replacing the hand-maintained file.

## Capabilities

### Modified Capabilities

- `marketing-site`: comparison, honesty in the hero, upload way in, example pages, generated
  sitemap, `llms.txt`.

## Impact

- `apps/marketing`: `vite.config.mts` (routes, generation, sitemap), `src/examples.ts` (new),
  `locale.ts`, `content.ts`, `content.es.ts`, `render.ts`, `site.css`, `render.spec.ts`, both
  home pages, new shells under `resume-examples/` and `es/ejemplos-de-curriculum/`,
  `public/llms.txt`; `public/sitemap.xml` removed (generated).
- Depends on #105. No adapter, port or endpoint. **Zero LLM spend. No PII**: every candidate is
  invented; no structured data describes a person.
