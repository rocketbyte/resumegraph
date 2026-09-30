# Design — marketing-examples-and-conversion

## Adopted, adapted, rejected

| Tactic (how many of 8 use it)                                             | Here                                                                                            |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Example-by-job and template pages (8/8)                                   | Adopted, merged into one page per template                                                      |
| Comparison table (Novoresume)                                             | Adopted; facts only                                                                             |
| AI honesty up front (5/8)                                                 | Adopted, stated positively                                                                      |
| Upload-first entry (4/8)                                                  | Adopted as the secondary action                                                                 |
| Page for AI answer engines (Resume Worded)                                | Adopted: `/llms.txt`                                                                            |
| Free score before sign-up (8/8)                                           | Deferred: a public model call breaks the metering gate; a deterministic check is its own change |
| User counts, ratings, logo walls, testimonials, multipliers, press badges | Rejected until true                                                                             |
| Money-back guarantee, free PDF                                            | Business decisions, not in this change                                                          |

## Example pages

- URL: `/resume-examples/<job>` and `/es/ejemplos-de-curriculum/<puesto>`; slugs derived from
  each candidate's role, unique per language (tested).
- Content: H1 "<Role> resume example"; the resume in its template, enlarged; "invented example"
  label; the template's catalog description and ATS guarantees; three tips linking to the
  articles; "Use this template" (`?template=<id>&from=example`); four other examples.
- Structured data: `BreadcrumbList` only — never a `Person`.
- Title and description inside SERP limits, tested for every page.

## Generation

One shell per language holds the page frame. `generateBundle` renders each detail page from it
through the same page transform as every other page, copies the built stylesheet link from the
index page, and emits `resume-examples/<slug>/index.html`. The dev server resolves the same URLs
through the same function. The sitemap is emitted from `PAGE_PATHS`.
