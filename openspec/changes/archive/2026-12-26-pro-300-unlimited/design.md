# pro-300-unlimited: design

## Context

### What it costs now

Prices saved in `apps/api/src/dev/benchmark/prices.ts` (read 2026-12-25). Real runs are the owner's,
on 2026-12-26.

| Work                                |  Model cost | Source                                         |
| ----------------------------------- | ----------: | ---------------------------------------------- |
| Tailored resume, new version        |     $0.0073 | average of 2 real runs ($0.0074, $0.0071)      |
| Tailored resume, benchmark          |     $0.0038 | longest case, `docs/unit-economics.md` §2      |
| Tailored resume, old version        |      $0.109 | average of 6 production runs, 2 to 15 December |
| Cover letter                        |     $0.0010 | 1 real run                                     |
| Translation                         |     $0.0015 | 1 real run (benchmark, longest case: $0.0020)  |
| Career profile addition             |     $0.0026 | import plus merge, benchmark                   |
| Resume written again                |     $0.0046 | the writer step of 1 real run                  |
| Skills assessment, new questions    | about $0.01 | estimate from the code, below                  |
| Skills assessment, stored questions |          $0 | no model call                                  |

Servers add about $0.0005 a resume and $0.0002 to $0.0004 for the rest. PayPal takes 3.49% + $0.49,
and 1.5% more on international payments.

**What an assessment costs.** Synapset, our own service, writes the questions once with Haiku 5.5 and
keeps them for two years in a pool that every account shares. Grading and serving stored questions
call no model. A test is 21 questions. Writing 21, with a quarter spare and a blind check of every
answer, is estimated at 9,000 tokens read and 13,000 written: $0.0074, rounded up to 1 cent for a second
round. A topic holds 100 questions in each language, about five tests, so it costs about 5 cents once
and then nothing. This is an estimate, not a measurement: task 0.1 replaces it with Synapset's recorded
cost.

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

### What pricing guidance says

- Describe each plan in one sentence that says who it is for ([Stripe][stripe-packaging]).
- Show the differences, not every feature on every plan ([Stigg]).
- Use "unlimited" only for the thing it describes, keep the limit next to it rather than behind an
  asterisk, and say what happens when it is reached ([SaaSFrame]).
- Limits that stop customers before they get value drive them away ([Stripe][stripe-packaging]).
- Two sources advise against unlimited plans, because the heaviest users pay the same
  ([Baremetrics], [Stripe Atlas][stripe-atlas]). Keeping the 300 answers that.
- AT&T paid $60 million over "unlimited" data that it slowed without saying so ([FTC]). This is not
  legal advice; it is a risk the owner has accepted in D3.

## Goals / Non-Goals

**Goals:** Pro reads as generous as its competitors, everywhere it is shown, and every word is literally true. No
billing term loses money in real use.

**Non-Goals:** changing any price, Free, Starter, or the AI pipeline.

## Decisions

### D1. Pro is limited by resumes only: 300 a month

300 is ten a day, every day. It costs $2.34 to serve at the measured cost and $6 at 2 cents.

**The 300 are a monthly window, spent at any pace.** No daily limit applies to making a resume: someone
may make 60 in a weekend and none for a week. The window is the calendar month the meter already
uses, in UTC. It opens full on the first day, and what is left does not carry over. Someone who
subscribes mid-month gets the whole 300 for the rest of that month.

_Rejected: no limit._ One shared account or script could make thousands on one plan.
_Rejected: "Unlimited resumes\*" with a fair-use note of 300._ It is a stronger headline, but it
says unlimited about something that is capped. The catalog forbids that, and so should we.

### D2. Prices stay, and every term stays profitable

Pro stays at $29.95 monthly, $23.95 quarterly and $19.95 annually (the owner's decision, 2026-12-26). Per account,
each month, after PayPal's domestic fee, assessments included:

| Pro term  | Kept after fee | Heavy real use | Heavy use at 2¢ a resume | Every daily limit, all month |
| --------- | -------------: | -------------: | -----------------------: | ---------------------------: |
| Monthly   |         $28.41 |     **$24.60** |               **$20.28** |                   **$14.21** |
| Quarterly |         $22.95 |     **$19.14** |               **$14.82** |                    **$8.75** |
| Annual    |         $19.21 |     **$15.40** |               **$11.08** |                    **$5.01** |

- **Heavy real use, $3.81:** 300 resumes ($2.34), 100 letters ($0.12), 100 translations ($0.24), 150 career
  profile additions ($0.45), 100 resumes written again ($0.46) and 20 assessments, all with new questions
  ($0.20).
- **At 2 cents, $8.13:** resumes, rewrites and assessments at about twice their cost or more.
- **Every daily limit, $14.21:** 300 resumes, then every day for 30 days 40 letters, 25 translations and 25
  additions ($5.42), 25 resumes written again ($3.45) and 10 assessments with new questions ($3.00). Even this
  account does not lose money, at the measured cost and without an affiliate.
- **With an affiliate's share** (30% of monthly, 20% of longer terms) a heavy real user still leaves $15.62, $14.35
  and $11.41.
- **At the old cost this fails:** 300 × $0.109 = $32.70. Hence the release gate in task 6.1.

### D3. "Unlimited" means no monthly limit, with a private daily safety limit

| Work                           | Per hour       | Per day  |
| ------------------------------ | -------------- | -------- |
| Making a resume                | 20 (as today)  | none     |
| Writing the same resume again  | 20 (as today)  | 25 (new) |
| Cover letter                   | 20 (new)       | 40 (new) |
| Translation that calls a model | 20 (new)       | 25 (new) |
| Career profile addition        | 20 (as today)  | 25 (new) |
| Assessment graded              | 30 (as today)  | 10 (new) |
| Download                       | 120 (as today) | none     |

- 25 a day is one every 38 minutes for 16 hours. Cover letters get 40, because resumes have no daily limit and each
  one can need a letter. The extra 15 cost at most about $0.54 a month. Ten assessments take about three and a half hours.
- **No work that calls a model is left without a limit** (the owner's rule, 2026-12-26). "Unlimited" is what a person
  experiences, never what the server allows. A new feature that calls a model needs its limit before it ships.
- **Writing a resume again had only an hourly limit**, although it runs the most expensive step and draws no allowance:
  a script could have cost about $66 a month. The first writing of a resume never counts towards the daily limit, so it
  cannot get in the way of the 300.
- They apply to every plan, through the existing limiter, as a second window. Each is configurable
  like the hourly ones.
- Over the limit, the answer is `429` with `Retry-After`, never `402`: buying more is not the way
  forward. The app says when to try again.
- The hourly check and the daily check are counted together: a request refused by one is not
  charged to an allowance.
- **The daily limits are private** (the owner's decision, 2026-12-26). No page, FAQ, terms, app message, email or API
  response states them or says that they exist. They live in `apps/api` (`rate-limit.ts`) and never in `libs/core`,
  which is bundled into the web app and read by the marketing build.
- **Private is not denied.** No copy says "no limits", "no caps" or "truly unlimited", and a refusal never blames an
  outage. Support answers truthfully if a customer asks.
- **The terms keep a general clause**, with no figures and no mention of a daily limit: accounts used by scripts or
  shared between people may be slowed, paused or closed.
- The limiter lets work through if its store is down, as today. That is a short outage, not a leak.

_Considered: stating the figures beside the claim, or in the FAQ._ It is the safer choice, and what the FTC case was
about. The owner chose to keep them private: Rezi, Huntr and Kickresume state none, on their pricing pages or in the
terms that could be read, and a person is not expected to reach these.

### D4. How the meter represents it

- `PLANS[plan].translations`, `source_additions` and `assessments` are `number | null`. `null` means no monthly
  limit, as assessments already do. Never a large number.
- `PLANS[plan].cover_letters` is new: `null` on Pro (unlimited), `'shared'` on Free and Starter, where a letter
  keeps drawing on the resume allowance.
- `cover_letter` is a new metered operation, decided in the same transaction. In this order:
  1. The plan's letters are unlimited and its allowance is open: it succeeds, is counted and draws nothing.
  2. It is the first letter for a run whose `funded_by` is `credit`: it succeeds and draws nothing.
  3. Otherwise it draws exactly as today: the allowance or grant, then a credit.
- **Step 2 is claimed on the run, atomically, and given back if the letter fails**, so two requests at once cannot both
  be free and a failure costs nothing. A second letter for the same resume draws as today, and so does a letter
  written from a pasted posting, which has no resume. A letter costs about $0.001, so a $0.70 credit still earns
  about $0.62 after fees. Resumes already bought with a credit gain the letter too.
- The reservation records which of these paid, so `release` returns the unit to the right place.
- Unlimited use is still **counted**, so real use can be read before the limits are looked at again.
- `GET /usage` reports a `null` limit and no remaining figure for unlimited work.

**An open tab from before the deploy** reads `translations_limit` as a number and would refuse `null`. The web app
and API ship together, and a reload fixes it. The only Pro account is the owner's, so no compatibility field is
added.

### D5. The copy

Say who the plan is for, state the one limit as a benefit, and let "unlimited" stand only where it is true. No
urgency, no "most popular", no invented numbers. Figures in braces come from the catalog.

**Pro** (featured): "For people applying every week." / "Para quienes postulan todas las semanas."

| #   | English                                                                                      | Spanish                                                                        |
| --- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 1   | {300} matched resumes each month                                                             | {300} currículums adaptados al mes                                             |
| 2   | Unlimited cover letters                                                                      | Cartas de presentación ilimitadas                                              |
| 3   | Unlimited resume translations                                                                | Traducciones de currículum ilimitadas                                          |
| 4   | Unlimited additions to your career profile                                                   | Incorporaciones ilimitadas a tu perfil profesional                             |
| 5   | Unlimited skills assessments                                                                 | Evaluaciones de habilidades ilimitadas                                         |
| 6   | Unlimited downloads of your designed resumes and cover letters, with no watermark            | Descargas ilimitadas de tus currículums y cartas con diseño, sin marca de agua |
| 7   | The coach, match report, career profile, templates, plain text and tracker lines, as on Free | Las mismas líneas que en Gratis                                                |

**Pro's list carries no note about limits.** The sentence that stated them is removed.

**When a daily limit is reached:** "You've been busy today! You can write more cover letters {tomorrow}." / "¡Hoy has
avanzado mucho! Podrás escribir más cartas de presentación {mañana}." The feature and the time change to fit. It gives no
figure and offers nothing to buy. An hourly refusal says the same with its own time, without "today".

_Decided while building:_ the time is always the wait itself, "in 5 hours", never the word "tomorrow". The day's window
turns at midnight UTC, which is the afternoon or evening in the Americas, so "tomorrow" would send people back too early.

**When the 300 are used:** "Your resumes come back on {January 1}. Everything else keeps working." / "Tus currículums
vuelven el {1 de enero}. Todo lo demás sigue funcionando." The existing way to buy more stays beside it.

**The marketing page still lists every feature.** Pro's card names what it inherits from Free and then what it adds,
as today. The app's plans page and checkout list the plan in full. Free's and pay as you go's copy does not change.

### D6. Every feature and every surface is covered

What a Pro customer is told, and what is enforced. Nothing may be missing from the right-hand columns.

| Feature                                    | Pro                      | Card says         | Enforced by            |
| ------------------------------------------ | ------------------------ | ----------------- | ---------------------- |
| Matched resumes                            | **300 a month**          | the figure        | the meter              |
| Cover letters                              | Unlimited                | "Unlimited"       | daily safety limit     |
| Resume translations                        | Unlimited                | "Unlimited"       | daily safety limit     |
| Career profile additions and imports       | Unlimited                | "Unlimited"       | daily safety limit     |
| Skills assessments                         | Unlimited                | "Unlimited"       | daily safety limit     |
| Downloads, no watermark                    | Unlimited                | "Unlimited"       | hourly limit           |
| Templates and edits                        | Unlimited                | "unlimited edits" | nothing: no model call |
| Application tracker, interviews, reminders | Unlimited, on every plan | "free"            | nothing: no model call |
| Coach and match report                     | With every resume        | as on Free        | comes with the resume  |

| Surface                       | Shows the 300                        | Shows what is unlimited         |
| ----------------------------- | ------------------------------------ | ------------------------------- |
| Marketing pricing section     | first line of Pro                    | each line                       |
| App plans page and checkout   | first line of Pro                    | each line                       |
| Sidebar plan line and details | what is left, and the day it resets  | listed in the details           |
| Account screen                | used, left, and the day it resets    | listed under the meter          |
| When the 300 are used         | the return date, and how to get more | "Everything else keeps working" |
| Feature screens               | tailoring only                       | no count, no upgrade prompt     |
| FAQ and terms, both languages | the figure and the monthly window    | which features are unlimited    |

### D7. The customer sees the 300-resume window

- **Sidebar:** "{212} of {300} left", and in its details "Resets {January 1}" and "Unlimited: cover letters,
  translations, career profile, assessments and downloads" / "Quedan {212} de {300}", "Se renueva el {1 de enero}"
  and "Ilimitado: cartas de presentación, traducciones, perfil profesional, evaluaciones y descargas".
- **Account screen:** the same meter with "{88} of {300} resumes used", the reset date and the unlimited list.
- **Before it runs out:** the ring turns amber at a tenth of the allowance, 30 on Pro. Today it does so at
  one left, which is too late on 300. Free, with two, keeps today's rule.
- **The reset date is worked out from the period the meter reports**, so the date shown and the
  day the 300 return cannot differ. A cancelled plan shows its end date instead.

### D8. The false-"unlimited" checks follow the catalog, not a word list

Today a test forbids "unlimited" on any line that mentions a cover letter. That line is now true on
Pro and false on Free. The check becomes: **a line may say unlimited only for an operation whose
catalog limit is `null` on that plan.** Resumes always have a number, so an "unlimited resumes" line
fails on every plan, in both languages. The same rule replaces the ones in the marketing and web tests.

## Risks / Trade-offs

- **Two real runs set the cost** → every figure is also checked at 2 cents, and task 6.4 reads real production costs
  two weeks after release.
- **The fallback model costs about $0.05 a run** → watch `model` in the `[usage]` logs. If more than one writer call
  in ten needs it, look at the limits again.
- **Assessment cost is estimated** → task 0.1 confirms it from recorded cost, and the release waits for it.
- **Assessments share one daily generation budget across all accounts** in Synapset ($20 by default). If it is spent,
  topics without questions wait until the next day and stored ones keep working → ten a day keeps one account to
  about 10 cents of it.
- **The daily limit weakens the word "unlimited"** → it is 25 a day, 40 for letters, far above what a person does.
- **The limits are private, so a customer who reaches one may feel misled** and ask for a refund or complain → task 6.4
  counts refusals. If real customers reach a limit, raise it or publish it.

## Deferred

Decided or found while writing this, and left out on purpose:

- **Pay as you go at $0.50, $0.40 and $0.30** by quantity, and lower quarterly and annual prices. The figures are in
  this file's history (pull requests #334 and #335).

## Migration Plan

1. The cheaper pipeline is live and its cost confirmed (task 6.1).
2. The API and web app deploy together, then the marketing site, so no page sells what is not served.
3. No data migration: missing counters read as zero. PayPal is not touched.

**Rollback:** set the catalog's numbers back. Limits and copy follow it.

## Open Questions

None that block building. Task 0.1 can change the assessment limit.

[Rezi]: https://www.rezi.ai/pricing
[Huntr]: https://huntr.co/pricing
[Kickresume]: https://www.kickresume.com/en/pricing/
[stripe-packaging]: https://stripe.com/resources/more/saas-pricing-and-packaging-strategy
[stripe-atlas]: https://stripe.com/guides/atlas/saas-pricing
[Stigg]: https://www.stigg.io/blog-posts/7-great-saas-pricing-page-examples-and-why-they-work
[SaaSFrame]: https://www.saasframe.io/blog/ai-saas-pricing-pages-patterns-and-real-examples
[Baremetrics]: https://baremetrics.com/blog/never-offer-unlimited
[FTC]: https://www.ftc.gov/legal-library/browse/cases-proceedings/122-3253-att-mobility-llc-mobile-data-service
