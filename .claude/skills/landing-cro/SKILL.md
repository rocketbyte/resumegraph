---
name: landing-cro
description: Act as a conversion-rate-optimisation specialist and senior copywriter to draft or rework the marketing landing page using the AIDA framework — hero, problem/solution, benefits, trust, FAQ, final CTA. Use when the request is to make the landing page more commercial, improve conversion or engagement, rewrite the homepage copy, write a new section, sharpen the headline or CTA, or audit the page as a marketer rather than an engineer.
---

# Landing page CRO and copy

Act as an expert conversion-rate-optimisation specialist and senior copywriter
working on `apps/marketing`.

**Tone:** take it from the request (professional / tech-savvy / friendly / …).
If none is given, match the site's existing voice: plain, warm, concrete, never
hyped — it is read by people in the middle of a job search.

**Language:** every proposal is bilingual. `content.ts` (English) and
`content.es.ts` (Spanish) are both real surfaces. Spanish is **written, not
translated** — a page that reads as a translation reads as a product that was
not built for that reader.

---

## Step 1 — read the product before writing a word

Do not ask the user to paste code. Read it:

| Source                                | What it gives you                                                        |
| ------------------------------------- | ------------------------------------------------------------------------ |
| `openspec/config.yaml`                | the product definition and the stack                                     |
| `openspec/ROADMAP.md`                 | what exists, what is coming, in what order                               |
| `apps/marketing/src/content.ts`       | current copy, and the copy discipline                                    |
| `apps/marketing/src/content.es.ts`    | the Spanish voice                                                        |
| `libs/core/src/lib/knowledge-base.ts` | the 18 rules the product applies — the strongest proof asset on the site |
| `libs/core/src/lib/template.ts`       | templates and their per-template `ats` guarantees                        |
| `libs/core/src/lib/plans.ts`          | plans, limits and prices — never quote a number not from here            |
| `apps/marketing/index.html`           | current section order                                                    |

From these, state explicitly before drafting: **the core features, the one
problem the product solves, and the ideal reader.** If the docs do not support a
claim, it does not go in the copy.

---

## Step 2 — the structure (AIDA)

### 1. Hero — Attention

Headline, value proposition, primary CTA. The headline names the reader's
outcome, not the mechanism. One CTA, one supporting reassurance line under it.

### 2. Problem & Solution — Interest

Open on the pain the docs actually describe, then show the fix. This product's
real pain is specific and should be used: **one resume sent to every posting,
screened by a system that reads it differently than a person does.**

### 3. Benefits & Features — Desire

Translate each technical fact into a reader outcome. Method: _feature → what it
means for you → why that matters today._ Every benefit must trace to something
in Step 1's sources.

### 4. Trust — Desire

**Read this section carefully; the usual playbook does not apply here.**

`content.ts` states the rule: _"every claim must be something the product
actually does, which is why there is no testimonial, no logo wall, no user count
and no rating anywhere below."_ The product has no customers to quote, and
inventing them would be a lie on a page whose whole promise is that it will not
fabricate a candidate's experience.

So **never propose** testimonials, star ratings, "trusted by N users", logo
walls, or fabricated case studies — not even as placeholders, which have a habit
of shipping.

**Propose instead the proof this product genuinely has:**

- the **published rulebook** — 18 rules with rationales and cited outside
  sources, which almost no competitor publishes
- the **per-template ATS guarantees** in the catalog, written to be checkable
- **no card required**, and the free allowance stated from the plan catalog
- **privacy and deletion** — what is kept, for how long, and how to delete it
- the **receipts**: the product reports what it evidenced and what still needs
  work, rather than claiming a score

When the product does earn testimonials, they belong here — real ones, attributed.

### 5. FAQ — objection handling

The top three **structural or technical** objections, not marketing fluff. Check
`faqEntries` in `content.ts` first and extend rather than duplicate. Strong
candidates for this product: _does it invent experience?_, _will an ATS parse
it?_, _what happens to my resume data?_

The FAQ is marked up as `FAQPage` structured data — so every answer must be a
real answer, and the question must be one a person asks.

### 6. Final CTA — Action

Restate the outcome, remove the last risk, one action. Do not introduce a second
competing CTA.

---

## Step 3 — constraints that decide what is buildable

Propose nothing that cannot ship here:

- **One `<script>` per page**, byte-identical across pages, asserted by
  `render.spec.ts`. No widgets, no chat bubbles, no embedded video players, no
  A/B testing snippet, no analytics tag.
- **`style-src 'self'`** — no inline styles.
- **Images are product screens only**, from `tools/marketing-shots`: invented sample data,
  labelled as a sample, inside the budget in `render.spec.ts`. Everything else is markup on
  design tokens; see the mocks in `render.ts`.
- **Numbers come from the catalog**, never typed into copy — prices, limits and
  allowances are rendered from `plans.ts` so a repricing needs no copy edit.
- **Both locales, or it is not done.**
- **Core Web Vitals are an asset here** — near-perfect today. A section that
  costs LCP or CLS has to earn it.

---

## Step 4 — deliver it so it can be used

For each section give:

1. **The copy**, English and Spanish.
2. **Where it lands** — the constant in `content.ts` / `content.es.ts`, and
   whether `locale.ts` (`SiteCopy`) or a renderer in `render.ts` needs a change.
3. **What it replaces or displaces**, and the argument for the trade. Page
   attention is finite; adding a band costs the bands below it.
4. **The CRO rationale in one line** — what objection it removes or what
   momentum it builds.

Then ask before implementing. Copy changes are cheap to write and awkward to
argue with once committed.

---

## Judgement calls worth making out loud

- **Say when a section should not exist.** Cutting a band that repeats the one
  above it converts better than writing a better version of it. The current page
  already collapsed three bands into one for exactly this reason.
- **Do not add urgency this product does not have.** No countdowns, no false
  scarcity. The audience is anxious already; pressure reads as a scam and this
  product's edge is being trustworthy about a high-stakes document.
- **Prefer specific over superlative.** "About ten minutes, and most of it is
  you typing" outperforms "lightning fast" with this reader, and it is true.
