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

- **The articles are short, plain and current** — roughly 500 to 800 words in
  five or six sections, written warmly, because they are read by people in the
  middle of a job search.

- **Two 2026 developments are covered**, because advice written against 2018
  research alone is now incomplete. Résumé screening became a high-risk use under
  the EU AI Act on 2 August 2026, carrying human-oversight and transparency
  obligations; Illinois has required employers to tell applicants when AI is used
  in hiring decisions since 1 January 2026. A 2026 survey of hiring teams found
  87% use AI in at least one stage of recruitment, and 86% agree AI makes
  verifying a candidate's authenticity harder — which is the strongest argument
  there is for specific, checkable detail over polished generic writing.

- **Four articles carry researched context, every passage cited.** The evidence
  is real and checkable: the "75% of résumés are rejected by an ATS" figure
  traces to a 2012 sales pitch from a company that published no methodology and
  closed the next year, and Jobscan — who sell ATS optimisation — say plainly
  that an ATS rarely rejects anyone and the claim "is simply not true"; what it
  does is index you for a search that 99.7% of recruiters use. Ladders' eye
  tracking measured six seconds in 2012 and 7.4 in 2018, and mapped the fixed
  path attention takes. ResumeGo's simulation of 482 recruiters over 7,712
  résumé choices found a 2.3× preference for two pages.

- **The articles are positive and consistent with each other.** They explain how
  screening works rather than characterising common beliefs as false, and none
  argues against a rule printed on the same page. A reader arrives to decide what
  to do; a site arguing with itself does not help them.

- **Each article is dated rather than versioned.** The subtitle shows when it was
  last written, in the reader's language, and the same date is published as
  `datePublished` and `dateModified` — which is what a search result can show,
  where a rulebook version means nothing outside this repository.

- **`Article` and `BreadcrumbList` structured data**, versioned by the
  **rulebook's** version rather than a build timestamp.

## Non-goals

- **No dated posts, no author bylines, no comments, no RSS.** This is a reference
  work, not a publication with a cadence. A "last updated" that moved on every
  deploy would tell a search engine the content changed when nothing had.

- **No advice beyond the rulebook.** If a practice is worth telling a candidate
  to follow, it is worth the system applying — so it belongs in `libs/core`
  first, and reaches the blog from there. Cited context describes the world; it
  never introduces a rule the product does not apply.

- **No uncited claims.** Statistics that are repeated everywhere and sourced
  nowhere are exactly what this blog is positioned against, so a passage without
  a citation fails a test rather than shipping.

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
2. **`length-by-seniority` may still want revisiting in `libs/core`.** ResumeGo's
   study is the strongest evidence available on résumé length, and it is warmer
   toward two pages than the current rule ("one page under ten years") is. The
   articles no longer editorialise about that — they give guidance a reader can
   act on — so the question now lives here rather than on the site. Changing the
   rule is `resume-knowledge-base`'s call.

3. **Two figures widely repeated for 2026 were deliberately not used.** Several
   aggregators cite "80% of hiring managers can spot an AI résumé at a glance"
   and "62% reject AI résumés that lack personalisation" and attribute them to a
   survey that, on checking the publisher's own report, contains neither. They
   are not on the site.

4. **Two articles carry no external context** because no study was found worth
   citing for them. That is the honest state and not a gap to be filled with
   filler; if good evidence turns up, it belongs beside the rule it supports.
