# pro-300-unlimited: design

## Context

### What it costs now

Prices saved in `apps/api/src/dev/benchmark/prices.ts` (read 2026-12-25). Real runs are the owner's,
on 2026-12-26.

| Work                         | Model cost | Source                                          |
| ---------------------------- | ---------: | ----------------------------------------------- |
| Tailored resume, new version |    $0.0073 | average of 2 real runs ($0.0074, $0.0071)       |
| Tailored resume, benchmark   |    $0.0038 | longest case, `docs/unit-economics.md` §2       |
| Tailored resume, old version |     $0.109 | average of 6 production runs, 2 to 15 December  |
| Cover letter                 |    $0.0010 | 1 real run                                      |
| Translation                  |    $0.0015 | 1 real run (benchmark, longest case: $0.0020)   |
| Career profile addition      |    $0.0026 | import plus merge, benchmark                    |
| Skills assessment            |  not known | runs on Synapset, our own service; see task 0.1 |

Servers add about $0.0005 a resume and $0.0002 to $0.0004 for the rest. PayPal takes 3.49% + $0.49,
and 1.5% more on international payments.

**Two real runs are few.** The real cost was 70% above the benchmark average, so every decision here
is also checked at **2 cents a resume**, which leaves room for retries and the fallback model.

### What others sell

Read on their own pages on 2026-12-26, except where noted. Prices change often.

| Product          | Paid plan, monthly       | Paid limits                                          | Free                 |
| ---------------- | ------------------------ | ---------------------------------------------------- | -------------------- |
| [Rezi]           | $29 ($19 quarterly)      | Unlimited resumes and AI                             | 1 resume, 3 PDFs     |
| [Huntr]          | $40 ($26.66 half-yearly) | Unlimited tailored resumes, letters and AI           | 2 tailored resumes   |
| [Kickresume]     | $19 ($4.50 yearly)       | Unlimited resumes and letters; no AI limit is stated | Limited templates    |
| **Resume Graph** | $29.95 ($19.95 yearly)   | 100 resumes or letters today                         | 2 resumes or letters |

Teal and Jobscan could not be read. None of the three pages carries a fair-use note.

| Pay per use          | Price per resume                      | Note                                 |
| -------------------- | ------------------------------------- | ------------------------------------ |
| [NextCV]             | $3.00 for 1, $1.27 at 15, $0.78 at 50 | Letter included; written by NextCV   |
| [ResumyAI]           | $1.00 at 5, $0.71 at 14, $0.66 at 30  | Third-party review                   |
| WadeCV               | from $0.40                            | From a search summary, not confirmed |
| **Resume Graph now** | $0.70 at 10, $0.60 at 25, $0.50 at 60 | Letter takes a second credit         |

### What pricing guidance says

- Describe each plan in one sentence that says who it is for ([Stripe][stripe-packaging]).
- Show the differences, not every feature on every plan ([Stigg]).
- Use "unlimited" only for the thing it describes, keep the limit next to it rather than behind an
  asterisk, and say what happens when it is reached ([SaaSFrame]).
- Limits that stop customers before they get value drive them away ([Stripe][stripe-packaging]).
- Two sources advise against unlimited plans, because the heaviest users pay the same
  ([Baremetrics], [Stripe Atlas][stripe-atlas]). Keeping the 300 answers that.
- AT&T paid $60 million over "unlimited" data that it slowed without saying so ([FTC]). This is not
  legal advice; it is the reason D3 discloses the limit where the claim is made.

## Goals / Non-Goals

**Goals:** an offer that compares well with "unlimited" competitors and is literally true; a lower
entry price; no plan, term or purchase that loses money in real use.

**Non-Goals:** changing the monthly price, Free, Starter, or the AI pipeline.

## Decisions

### D1. Pro is limited by resumes only: 300 a month

300 is ten a day, every day. It costs $2.34 to serve at the measured cost and $6 at 2 cents.

_Rejected: no limit._ One shared account or script could make thousands on one plan.
_Rejected: "Unlimited resumes\*" with a fair-use note of 300._ It is a stronger headline, but it
says unlimited about something that is capped. The catalog forbids that, and so should we.

### D2. Monthly stays at $29.95, the longer terms fall, and every term stays profitable

| Pro term  | Per month  | Billed      | Saving        | Same price in credits |
| --------- | ---------- | ----------- | ------------- | --------------------- |
| Monthly   | $29.95     | $29.95      |               | 100                   |
| Quarterly | **$19.95** | **$59.85**  | $30.00 (33%)  | 67                    |
| Annual    | **$16.95** | **$203.40** | $156.00 (43%) | 43                    |

The owner decided this on 2026-12-26. Lowering the monthly price to $19.99 was considered and
rejected: it would keep $15.65 of a heavy user's month instead of $25.26, so it needs about 60% more
customers to earn the same, and it would leave no reason to choose a longer term. Nobody but the
owner had bought Pro when the prices were last reviewed, so nothing shows that $29.95 is what stops
people. The longer terms are where a competitor is cheaper.

Per account, each month, after PayPal's domestic fee:

| Pro term  | Kept after fee | Heavy real use | Heavy use at 2¢ a resume | A script at every limit |
| --------- | -------------: | -------------: | -----------------------: | ----------------------: |
| Monthly   |         $28.41 |     **$25.26** |               **$21.60** |              **$14.37** |
| Quarterly |         $19.09 |     **$15.94** |               **$12.28** |               **$5.05** |
| Annual    |         $16.32 |     **$13.17** |                **$9.51** |               **$2.28** |

- **Heavy real use:** 300 resumes ($2.34), 100 letters ($0.12), 100 translations ($0.24) and 150
  career profile additions ($0.45): $3.15.
- **A script at every limit:** 300 resumes plus 60 letters, 60 translations and 60 additions every
  day for 30 days: 1,800 × ($0.0011 + $0.0024 + $0.0030) = $11.70, and $14.04 in all.
- **Assessments are excluded** until task 0.1 measures them.
- **With an affiliate's share** (30% of monthly, 20% of longer terms) a heavy real user still leaves
  $16.28, $11.95 and $9.78. Only one case loses money: a script at every limit all month, on the annual
  term, bought through an affiliate, at −$1.11 a month. The terms already allow suspending it.
- **A referred buyer's first payment is 25% off quarterly and 30% off annual**, so $44.89 and $142.38.
  The rates do not change. An annual one, after the fee, the 20% commission and heavy real use,
  leaves $5.89 a month.
- **At the old cost this fails:** 300 × $0.109 = $32.70. Hence the release gate in task 6.1.

### D3. "Unlimited" means no monthly limit, with a stated daily safety limit

| Work                           | Per hour      | Per day  |
| ------------------------------ | ------------- | -------- |
| Cover letter                   | 20 (new)      | 60 (new) |
| Translation that calls a model | 20 (new)      | 60 (new) |
| Career profile addition        | 20 (as today) | 60 (new) |
| Assessment graded              | 30 (as today) | 30 (new) |

- They apply to every plan, through the existing limiter, as a second window. Each is configurable
  like the hourly ones.
- Over the limit, the answer is `429` with `Retry-After`, never `402`: buying more is not the way
  forward. The app says when to try again.
- The hourly check and the daily check are counted together: a request refused by one is not
  charged to an allowance.
- The figures shown to customers come from the catalog, so the copy and the limiter read one number.
- The limiter lets work through if its store is down, as today. That is a short outage, not a leak.

_Rejected: a quiet limit, or one only in the terms._ Common, but it is what the FTC case was about.

### D4. How the meter represents it

- `PLANS[plan].translations`, `source_additions` and `assessments` are `number | null`. `null`
  means no monthly limit, as assessments already do. Never a large number.
- `PLANS[plan].cover_letters` is new: `null` on Pro (unlimited), `'shared'` on Free and Starter,
  where a letter keeps drawing on the resume allowance.
- `cover_letter` is a new metered operation. It is decided in this order, in the same transaction:
  1. The plan's letters are unlimited and its allowance is open: succeed. Count it, limit nothing.
  2. The letter is the first for a run whose `funded_by` is `credit`: succeed, and draw nothing.
  3. Otherwise it draws exactly as a resume does today: allowance or grant, then a credit.
- A cancelled plan whose allowance has ended skips step 1.
- Step 2 is claimed on the run, atomically, and given back if the letter fails, so two requests
  cannot both be free.
- The reservation records which of these paid, so `release` returns the unit to the right place.
- Unlimited use is still **counted** (`cover_letters`, `translations`, `source_additions`), so real
  use can be read before the limits are looked at again.
- `GET /usage` reports a `null` limit and no remaining figure for unlimited work.

**An open tab from before the deploy** reads `translations_limit` as a number and would refuse
`null`. The web app and API ship together, and a reload fixes it. The only Pro account is the
owner's, so no compatibility field is added.

### D5. Pay as you go: $0.50, $0.40, $0.30

Served cost of a credit: a resume and its letter, $0.009 with servers.

| Buy | Flat $0.30: price, profit | **Bands: price, profit** | Today: price, profit |
| --: | ------------------------- | ------------------------ | -------------------- |
|  10 | $3.00, $2.32 (77%)        | **$5.00, $4.25 (85%)**   | $7.00, $6.18 (88%)   |
|  25 | $7.50, $6.52 (87%)        | **$10.00, $8.94 (89%)**  | $15.00, $13.76 (92%) |
|  60 | $18.00, $16.34 (91%)      | **$18.00, $16.34 (91%)** | $30.00, $27.92 (93%) |
| 100 | $30.00, $27.56 (92%)      | **$30.00, $27.56 (92%)** | $50.00, $46.87 (94%) |

**A flat $0.30 is profitable, but it is not the best price.** On the smallest purchase it earns $1.93
less, 45%, and PayPal takes 20% of what the buyer pays. Bands lower every price by 29% to 40%, reach
the $0.30, and give a reason to buy more. $0.50 at ten is below the small-purchase prices confirmed
above (NextCV, ResumyAI).

**It does not undercut Pro.** Pro costs the same as 100 credits on the monthly term, 67 on the
quarterly and 43 on the annual. Below that, credits are cheaper and the page says so. Someone
applying every week gets 300 resumes and everything else unlimited for the same money.

**The existing rule still holds:** no quantity costs more than a larger one. 20 to 24 cost $10.00,
like 25, and 45 to 59 cost $18.00, like 60. The page offers the larger quantity.

The minimum stays at 10: below it the fixed $0.49 fee takes too much.

### D6. The false-"unlimited" checks follow the catalog, not a word list

Today a test forbids "unlimited" on any line that mentions a cover letter. That line is now true on
Pro and false on Free. The check becomes: **a line may say unlimited only for an operation whose
catalog limit is `null` on that plan.** Resumes always have a number, so an "unlimited resumes" line
fails on every plan, in both languages. The same rule replaces the ones in the marketing and web tests.

### D7. The copy

Principles: say who it is for, put the outcome before the feature, state the one limit as a benefit,
and let "unlimited" stand only where it is true. No urgency, no "most popular", no invented numbers.

**Section:** "Apply to every job with a resume made for it" / "Postula a cada empleo con un currículum
hecho para él". Under it: "Start free. Upgrade when your search picks up." / "Empieza gratis. Mejora tu plan
cuando tu búsqueda tome ritmo."

**Free** — "Try it on a real job before you pay." / "Pruébalo con una oferta real antes de pagar."
Its inclusions do not change.

**Pro** (featured) — "For people applying every week." / "Para quienes postulan todas las semanas."

| #   | English                                                                                      | Spanish                                                           |
| --- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1   | {300} matched resumes each month                                                             | {300} currículums adaptados al mes                                |
| 2   | Unlimited cover letters                                                                      | Cartas de presentación ilimitadas                                 |
| 3   | Unlimited resume translations                                                                | Traducciones de currículum ilimitadas                             |
| 4   | Unlimited additions to your career profile                                                   | Incorporaciones ilimitadas a tu perfil profesional                |
| 5   | Unlimited skills assessments                                                                 | Evaluaciones de habilidades ilimitadas                            |
| 6   | Designed resumes and cover letters to download, with no watermark                            | Currículums y cartas con diseño para descargar, sin marca de agua |
| 7   | The coach, match report, career profile, templates, plain text and tracker lines, as on Free | Las mismas líneas que en Gratis                                   |

**Beside Pro's list, in normal text, not a footnote:** "Unlimited means no monthly limit. To stop
automated use, each feature allows up to {60} a day, and assessments {30}." / "Ilimitado significa sin límite
mensual. Para evitar el uso automatizado, cada función permite hasta {60} al día, y las evaluaciones {30}."

**Prices on the cards:** the default term first, "{$19.95} a month, billed {$59.85} every 3 months" /
"{$19.95} al mes, se cobran {$59.85} cada 3 meses". Where a "from" price is shown: "From {$16.95} a
month, billed {$203.40} a year" / "Desde {$16.95} al mes, se cobran {$203.40} al año". It is never shown
without the amount billed.

**When the 300 are used:** "Your resumes come back next month. Everything else keeps working, and you can
buy more resumes from {$0.30} each." / "Tus currículums vuelven el próximo mes. Todo lo demás sigue
funcionando, y puedes comprar más currículums desde {$0.30} cada uno."

**Pay as you go** — "For a short search, without a subscription." / "Para una búsqueda corta, sin suscripción."
Price line: "From {$0.30} a resume. {10} for {$5.00}." / "Desde {$0.30} por currículum. {10} por {$5.00}."

| #   | English                                             | Spanish                                                        |
| --- | --------------------------------------------------- | -------------------------------------------------------------- |
| 1   | One matched resume and its cover letter, per credit | Un currículum adaptado y su carta de presentación, por crédito |
| 2   | Both to download with no watermark                  | Ambos para descargar, sin marca de agua                        |
| 3   | The more you buy, the less each one costs           | Cuantos más compras, menos cuesta cada uno                     |
| 4   | Used only after your plan's resumes run out         | Se usan solo cuando se agotan los currículums de tu plan       |
| 5   | Never expires                                       | No vencen nunca                                                |

Figures in braces are filled from the catalog. Taglines name no feature, as the catalog requires.

**The pricing page still lists every feature.** Pro's card names what it inherits from Free and then
what it adds, as today, and the app's plans page lists the plan in full.

## Risks / Trade-offs

- **Two real runs set the cost** → every figure is also checked at 2 cents, and task 6.5 reads real
  production costs two weeks after release.
- **The fallback model costs about $0.05 a run** → watch `model` in the `[usage]` logs. If more than
  one writer call in ten needs it, look at the limits again.
- **Assessment cost is unknown** → task 0.1 measures it before anything is built.
- **Lower credit prices earn less per sale**: $1.93 less on ten → accepted, to win the first purchase.
  Read the number of purchases after a month.
- **The daily limit weakens the word "unlimited"** → it is 60 a day and stated beside the claim.

## Migration Plan

1. The cheaper pipeline is live and its cost confirmed (task 6.1).
2. The API and web app deploy together, then the marketing site, so no page sells what is not served.
3. No data migration. Missing counters read as zero, and credits already bought gain the letter.
4. `api:sync-payment-plans` reprices the quarterly and annual PayPal plans and their referral plans,
   just before the deploy. Between the two, checkout for those terms is refused rather than
   mischarged. PayPal gives current subscribers the new price from their next renewal, and it is lower.
5. An earlier payment of $71.85 or $239.40 no longer matches a term by amount. `termForAmount` returns
   nothing and the recorded term is used, as the code does today; task 2.5 holds that with a test.
6. Credit orders are priced by the server from the catalog.

**Rollback:** set the catalog's numbers back and run the sync again. Limits and copy follow.

## Open Questions

None that block building. Task 0.1 can lower the assessment limit.

[Rezi]: https://www.rezi.ai/pricing
[Huntr]: https://huntr.co/pricing
[Kickresume]: https://www.kickresume.com/en/pricing/
[NextCV]: https://nextcv.net/en/blog/resume-builders-no-subscription
[ResumyAI]: https://aitoolsli.st/tool/resumyai
[stripe-packaging]: https://stripe.com/resources/more/saas-pricing-and-packaging-strategy
[stripe-atlas]: https://stripe.com/guides/atlas/saas-pricing
[Stigg]: https://www.stigg.io/blog-posts/7-great-saas-pricing-page-examples-and-why-they-work
[SaaSFrame]: https://www.saasframe.io/blog/ai-saas-pricing-pages-patterns-and-real-examples
[Baremetrics]: https://baremetrics.com/blog/never-offer-unlimited
[FTC]: https://www.ftc.gov/legal-library/browse/cases-proceedings/122-3253-att-mobility-llc-mobile-data-service
