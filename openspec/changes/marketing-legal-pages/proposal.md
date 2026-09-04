# marketing-legal-pages

## Why

The commercial site has one page. A product that takes a person's résumé, their
employment history and their answers about it — and charges money for the
result — cannot ship a front door with no privacy policy and no terms.

Three specific gaps:

- **Nothing tells a visitor what happens to their résumé.** The FAQ answers it in
  two sentences, which is the right length for a FAQ and nowhere near enough for
  the thing it is describing. A résumé plus a set of interview answers is dense
  personal data: employment history, employers, dates, and whatever the candidate
  volunteered about gaps in it.

- **Nothing names the sub-processors.** The résumé text is sent to a model
  provider to produce the rewrite. That is the single most material disclosure
  this product owes anybody, and the site does not make it.

- **There are no terms.** No statement of what the service is, what the
  allowances mean, who owns the output, or what the product does not promise —
  and "it will not invent your experience" is a real engineering guarantee that
  deserves to appear where it is binding rather than only where it sells.

## What Changes

- **Two new static pages**, `/privacy` and `/terms`, built from the same
  stylesheet and shipped by the same build as the front page. No framework, no
  script, no third page-generation mechanism.

- **A Legal column in the footer**, and a legal line linking both from every
  page including themselves.

- **The privacy policy states what is true TODAY**, not what the roadmap
  intends. `pii-retention-deletion` (#28) is not applied, so there is no
  automated retention window and no self-serve delete control; the policy says
  deletion is by request and does not describe a button that does not exist. When
  #28 lands it amends this page — which is the point of writing it this way.

- **The sub-processors are named**: the cloud platform, the model provider, the
  error reporter, and the payment provider, each with what it receives. The error
  reporter's entry states the constraint the code already enforces — no payloads,
  no free-text attributes, the account id as the only identifier that leaves the
  runtime.

- **The terms state the product's own guarantee**: the rewrite draws on the
  source résumé and the candidate's confirmed answers, and reports what it cannot
  cover rather than inventing it. It also states plainly what the product is not
  — it does not apply for jobs, and it does not promise interviews or offers.

- **`sitemap.xml` gains both pages.**

## Non-goals

- **No cookie banner, and no cookie policy section beyond a statement of fact.**
  The marketing site sets no cookies and runs no analytics or script at all; the
  page says exactly that rather than carrying boilerplate for consent it never
  needs to collect.

- **No change to the application, the pipeline, or any stored shape.** These are
  two documents on the commercial origin. Retention behaviour and the deletion
  path remain owned by `pii-retention-deletion` (#28); this change describes the
  current state, it does not implement a new one.

- **No jurisdiction-specific compliance claims.** The pages do not assert GDPR,
  CCPA or any framework by name, because asserting a framework is a commitment to
  machinery this product has not yet built (a DSAR path, a DPA, a representative).

## Impact

- **Affected specs:** `marketing-site` (MODIFIED — the commercial surface gains
  the legal documents and the obligation that they describe present behaviour).

- **Affected code:** `apps/marketing` only — two new HTML pages, the footer, the
  Vite input map, `sitemap.xml`, and tests.

- **Cost:** **Zero LLM spend.**

- **PII:** **None collected, and none newly possible.** Both pages are static,
  session-free and formless, exactly like the front page. What changes is that
  the site now _describes_ the personal data the application handles — it does
  not begin handling any itself.

## Open questions for the owner

These are stated rather than invented, because a legal page that guesses is worse
than one that is missing:

1. **The contact addresses.** The pages use `privacy@resumegraph.io` and
   `legal@resumegraph.io`. Those mailboxes must exist and be monitored before
   launch, or be replaced with ones that do.
2. **The governing jurisdiction and the operating entity.** The terms name
   neither, because neither is recorded anywhere in this repo. Both belong in the
   document before it is relied upon.
3. **Review.** This is a drafted starting point grounded in what the system
   actually does. It has not been reviewed by a lawyer and should be before the
   product takes money.
