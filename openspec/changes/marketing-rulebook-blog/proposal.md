# marketing-rulebook-blog

## Why

The site has one commercial page and no reason for anyone to arrive at it. A
candidate searching "how long should a résumé be" or "formato de currículum ATS"
is exactly the audience for this product and there is nothing here for them to
find.

The product also already owns the best possible answer to those questions.
`libs/core/knowledge-base.ts` holds 18 rules across seven dimensions, each with a
documented rationale, and it is the file `build-guide.ts` renders into the `GUIDE`
string injected into every agent call. That rulebook has never been published.

## What Changes

- **Seven articles, one per rulebook dimension, in both languages** — fourteen
  articles plus an index in each language, under `/blog` and `/es/blog` with
  translated slugs.

- **They are generated from `KNOWLEDGE_BASE`, not written.** An article renders
  the rules of its dimension **verbatim**, each with the rulebook's own
  rationale. Nothing is paraphrased into nicer words, because a paraphrase is a
  second copy that starts drifting the moment either side is edited.

- **Two tests bind the blog to the product in both directions.** Every statement
  published is asserted to be a statement in the rulebook, and every rule in the
  rulebook is asserted to be published. A rule added to `libs/core` appears in
  the blog on the next build; one deleted disappears from it.

- **A Spanish rendering of each rule, keyed by rule id** — so adding a rule to
  the rulebook fails a test for the missing translation rather than silently
  shifting every Spanish rule onto the wrong English one.

- **Each article closes with what the product actually does about that
  dimension**, which is the only part written rather than rendered, and is
  written to claim nothing the product does not do.

- **`Article` and `BreadcrumbList` structured data**, versioned by the
  **rulebook's** version rather than a build timestamp.

## Non-goals

- **No dated posts, no author bylines, no comments, no RSS.** This is a reference
  work, not a publication with a cadence. A "last updated" that moved on every
  deploy would tell a search engine the content changed when nothing had.

- **No advice beyond the rulebook.** If something is worth telling a candidate,
  it is worth the system applying — so it belongs in `libs/core` first, and
  reaches the blog from there.

- **No change to the rulebook itself.** This change publishes it; it does not
  edit a rule. `resume-knowledge-base` owns those.

## Impact

- **Affected specs:** `marketing-site` (MODIFIED — the commercial surface
  publishes the rulebook).

- **Affected code:** `apps/marketing` only. `libs/core` is **read** and not
  modified — the blog renderers take the rulebook as an argument, the way the
  pricing renderers take the catalog.

- **Cost:** **Zero LLM spend.** Nothing here calls a model; the articles are
  rendered from a static object at build time.

- **PII:** **None.** Sixteen more static, formless, session-free pages.

## Open questions for the owner

1. **The Spanish rule renderings have not been read by a native speaker** of the
   target market — the same caveat as the rest of the Spanish site.
2. **The rulebook is the product's opinion**, documented rationale and all. It is
   defensible and it is not a citation of external research; if the blog should
   cite sources, those belong in `libs/core` beside each rule rather than being
   added to the articles.
