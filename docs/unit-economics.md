# Unit economics

What each action costs to serve, what each plan earns after every cost, what the platform
costs to keep running, and what the prices should be. Model costs were measured on 2026-12-25, after
`ai-cost-and-speed` (#180), and Pro's limits and the real runs below on 2026-12-26 (`pro-300-unlimited`,
#183); the rest is from 2026-09-26.
Capacity and rate limits are in `docs/production-capacity.md`.

> **Re-check these numbers** when a prompt, a model, a price, a plan or the infrastructure
> changes. Section 8 says how.

## 1. What is assumed

| Input                   | Value used                                                                     | Confirm at                     |
| ----------------------- | ------------------------------------------------------------------------------ | ------------------------------ |
| Haiku 5.5 price         | $0.10 / $0.50 per million input / output tokens (prompts up to 100k tokens)    | Anthropic pricing page         |
| Sonnet 5 price          | $2 / $10 per million input / output tokens                                     | Anthropic pricing page         |
| Prompt cache            | writes 1.25× input, reads 0.1× input, 5-minute lifetime                        | Anthropic pricing page         |
| Cloud Run (us-central1) | $0.000024 per vCPU-second, $0.0000025 per GiB-second, while a request runs     | GCP pricing; Billing → Reports |
| Firestore (`nam5`)      | $0.06 per 100k reads, $0.18 per 100k writes; free: 50k reads, 20k writes a day | GCP pricing                    |
| PayPal                  | 3.49% + $0.49 a charge (US standard); **+1.5% on international payments**      | PayPal account → fees          |

Every step runs on Haiku 5.5. Sonnet 5 is only the fallback, for a third attempt or a refusal. In
the final benchmark 2 runs in 36 of the writer needed it, and 1 of the letter.

## 2. What an action costs

The longest resume of the benchmark (about 1,400 words, a senior accountant) with a cold cache, every
attempt counted; the average of the 12 cases is about 30% lower. Per step, with quality and time:
[`docs/ai-efficiency.md`](ai-efficiency.md).

| Action                | Model calls                                      | Model   | Infra   | **Total**   | Before #180 |
| --------------------- | ------------------------------------------------ | ------- | ------- | ----------- | ----------- |
| Import a resume       | `profile_structurer`                             | $0.0021 | $0.0003 | **$0.0024** | $0.016      |
| Tailoring, cold cache | `job_analyst`, `gap_analyst`, `writer`           | $0.0038 | $0.0005 | **$0.0043** | $0.087      |
| Tailoring, warm cache | same                                             | $0.0029 | $0.0005 | **$0.0034** | $0.073      |
| Cover letter          | `cover_letter_writer`                            | $0.0009 | $0.0002 | **$0.0011** | $0.020      |
| Add to career profile | none, when the matching rules settle every entry | $0      | $0.0001 | **≈ $0**    | ≈ $0        |
| … entries they cannot | `profile_merger`                                 | $0.0005 | $0.0001 | **$0.0006** | $0.012      |
| Translation           | `resume_translator`                              | $0.0020 | $0.0004 | **$0.0024** | $0.015      |
| PDF export            | none (renderer, 2 GiB, a few seconds)            | $0      | $0.0003 | **≈ $0**    | ≈ $0        |

**What real runs cost.** The owner's own, on 2026-12-26, model cost only. They are few, so the plan is
also checked at 2 cents a resume:

| Action                              |  Model cost | Source                                      |
| ----------------------------------- | ----------: | ------------------------------------------- |
| Tailored resume                     | **$0.0073** | average of 2 real runs ($0.0074, $0.0071)   |
| Tailored resume, before #180        |      $0.109 | average of 6 production runs, December      |
| Cover letter                        | **$0.0010** | 1 real run                                  |
| Translation                         | **$0.0015** | 1 real run                                  |
| Career profile addition             | **$0.0026** | import plus merge, benchmark                |
| Resume written again                | **$0.0046** | the writer step of 1 real run               |
| Skills assessment, new questions    | about $0.01 | estimate; Synapset's recorded cost not read |
| Skills assessment, stored questions |          $0 | no model call                               |

- **A real tailoring cost 70% more than the benchmark's longest case.** The table above it is the
  benchmark; §3 uses the real figure.
- **"Before" is the same resume on the earlier prompts and models**, at the confirmed Sonnet 5 price.
  The $0.15 this document gave for a tailoring assumed $3 / $15 and a longer real resume.
- **The writer is half of a tailoring's model cost.** Output length is the lever.
- **Infrastructure is now about 12% of a tailoring.** The long-work instance (1 vCPU, 1 GiB) is held
  for about 16 s on a long resume. That is worked out from the model's time, not measured in
  production.
- **A fallback costs as much as a whole tailoring did before** (about $0.05). If more than about one
  writer call in ten needed it, it would become the largest cost: watch `model` in the `[usage]` logs.

## 3. What a plan earns, per account per month

Current prices and limits (`libs/core/src/lib/plans.ts`), at the real costs of §2 with infrastructure,
after PayPal's domestic fee:

| Plan           | Price/mo | Kept after fee | Heavy real use | Heavy use at 2¢ a resume | Every daily limit, all month |
| -------------- | -------- | -------------: | -------------: | -----------------------: | ---------------------------: |
| Pro, monthly   | $29.95   |         $28.41 |     **$24.60** |               **$20.28** |                   **$14.21** |
| Pro, quarterly | $23.95   |         $22.95 |     **$19.14** |               **$14.82** |                    **$8.75** |
| Pro, annual    | $19.95   |         $19.21 |     **$15.40** |               **$11.08** |                    **$5.01** |
| Free, once     | $0       |              — |         −$0.06 |                   −$0.09 |                            — |

- **Pro limits one thing: 300 matched resumes a month.** Cover letters, translations, career profile
  additions, assessments and downloads have no monthly limit.
- **Private daily safety limits** keep a script from making that expensive (never stated to customers): 40 cover letters, 25 translations,
  25 career profile additions, 25 rewrites of a resume and 10 assessments a day.
- **Heavy real use ($3.81):** 300 resumes, 100 letters, 100 translations, 150 additions, 100 rewrites
  and 20 assessments with new questions.
- **Every daily limit ($14.21):** 300 resumes, then every limit reached on each of 30 days.
- **With an affiliate's share** (30% of monthly, 20% of longer terms), heavy real use still leaves
  $15.62, $14.35 and $11.41.
- **At the cost before #180 this plan loses money:** 300 resumes would cost $32.70. It must not be
  released before #180 to #182 are live (task 6.1 of the change).

Free, once: 2 tailorings or cover letters, 2 translations, 5 profile additions, 3 assessments.

**Credits** (one credit = a tailoring and its cover letter, about $0.009 to serve at the real cost):

| Purchase                 | Price  | Per credit | After fee | **Profit per credit** | Margin |
| ------------------------ | ------ | ---------- | --------- | --------------------- | ------ |
| 10 credits (the minimum) | $7.00  | $0.70      | $0.627    | **$0.62**             | 89%    |
| 25 credits               | $15.00 | $0.60      | $0.559    | **$0.55**             | 92%    |
| 60 credits               | $30.00 | $0.50      | $0.474    | **$0.47**             | 94%    |

**Reading it:**

- **Every term is profitable at any use the limits allow**, at the real cost and without an affiliate.
- **For ordinary use the payment fee is the largest cost**, and the $0.49 fixed part is 7% of the smallest credit
  purchase.
- **International buyers pay PayPal 1.5% more.** For a global product that takes about $0.45
  off a monthly Pro.

## 4. What the platform costs to keep running

Paid whether or not anyone uses it (production, at today's settings):

| Item                                           | Monthly     | Note                                                                                                                                |
| ---------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `api` warm instance (`API_MIN_INSTANCES=1`)    | $5–10       | Idle CPU and memory; the only real fixed cost. Set to 0 to save it, at the price of a cold start on the first request after idling. |
| Staging project                                | $0–10       | $0 if its API minimum is 0 (recommended); like production if 1.                                                                     |
| Cloud Scheduler (deletion sweep, retention)    | $0–0.30     | 3 jobs free per billing account                                                                                                     |
| Secret Manager                                 | ≈ $0.30     | per active secret version                                                                                                           |
| Artifact Registry (function images)            | $0.10–0.50  | grows with every deploy; keep a cleanup policy                                                                                      |
| Firebase Hosting, Auth, Logging, uptime checks | $0          | inside the free tiers at this scale (Auth: 50k monthly users)                                                                       |
| Firestore, Cloud Storage                       | $0          | inside the free tiers until a few hundred runs a day                                                                                |
| Sentry (Developer plan)                        | $0          | $26/mo for the Team plan if more seats or events are needed                                                                         |
| Domain                                         | ≈ $1        |                                                                                                                                     |
| **Total**                                      | **≈ $6–22** |                                                                                                                                     |

**Break-even is one subscriber.** A single Pro account in ordinary use earns $15–28 a month, which covers
every fixed cost above. The warm API instance now costs more than the model: 1,000 tailorings a month
are about $4 of model calls.

**What a scale scenario looks like** (cold prices, current plans): 100 Pro monthly subscribers
using 40% of their allowance, plus 1,000 Free accounts each using one tailoring:

| Line                           | Monthly    |
| ------------------------------ | ---------- |
| Pro revenue after payment fees | $2,841     |
| Pro model and infra            | −$27       |
| Free accounts                  | −$4        |
| Fixed                          | −$22       |
| **Profit**                     | **$2,788** |

## 5. What it earns today

Production, read-only, 2026-09-26:

| Fact                   | Value                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------- |
| Accounts               | 3                                                                                   |
| Active subscriptions   | 1: Pro monthly, the owner's own account                                             |
| Credit purchases       | 4, $27.30 in total, all the owner's (the owner holds 70 credits: 10 + 10 + 10 + 40) |
| Revenue from customers | **$0**                                                                              |
| Usage this month       | the owner: 27 tailorings or letters, 13 translations, 15 profile additions          |
| Cost of that usage     | about $4 in model calls, plus the fixed costs above                                 |
| Runs                   | 26 in all: 22 in September, 2 in August, 2 in July, one account each month          |

No paying customers yet: every subscription, purchase and September run is the owner's testing.

## 6. Recommended pricing

> Written on 2026-09-26 and since applied (`pricing-revision`, order 101). **The profits in this
> section and the next use the model costs of that day**, about $0.15 a tailoring. With today's costs,
> add to a Pro month about $4 at 25% use, $8 at 50% and $15 at 100%, and about $0.18 to a credit.
> Whether to change a price or a commission because of it is the owner's decision.

What comparable products charge, as last known (verify before relying on it; these change
often): Jobscan about $50 a month, Teal+ and Rezi about $29, Kickresume and Enhancv about
$19–25, most with lower prices for longer terms. Pro at $29.95 sits in the middle of that
range and includes more than most (tailoring, interview, cover letters, translation).

**Pro: keep the price, lower the allowance.** 100 tailorings or cover letters and 100
translations is still far beyond a job search, and it makes every term profitable even for
someone who uses all of it:

| Term      | Price/mo (billed) | Profit at 25% | 50%    | 100% use, cold   |
| --------- | ----------------- | ------------- | ------ | ---------------- |
| Monthly   | $29.95            | $24.36        | $20.32 | **$12.26 (41%)** |
| Quarterly | $23.95 ($71.85)   | $18.90        | $14.86 | **$6.79 (28%)**  |
| Annual    | $19.95 ($239.40)  | $15.16        | $11.12 | **$3.05 (15%)**  |

Quarterly goes up $1 a month and annual down $1, so the annual term reads as the clear best
deal (33% below monthly) while none of them can lose money.

**Credits: price for the person applying to one job, and make volume cheaper.** $0.39 is
below what the market charges for a single tailored application, and the payment fee takes 16%
of the smallest purchase. Keep the quantity slider (10–500) and make the unit price fall as the
quantity grows:

| Quantity | Unit price | Example       | Profit per credit | Margin |
| -------- | ---------- | ------------- | ----------------- | ------ |
| 10–24    | $0.70      | 10 for $7.00  | $0.44             | 63%    |
| 25–59    | $0.60      | 25 for $15.00 | $0.37             | 62%    |
| 60–500   | $0.50      | 60 for $30.00 | $0.29             | 57%    |

No quantity costs more than a larger one: 22 credits at $0.70 would be $15.40, more than 25
cost, so they are charged $15.00 and the page offers the 25. 60 credits cost the same as a month
of Pro with 100, so a heavy buyer is steered to the subscription; credits stay the answer for
"I only need one resume".

**Free: keep it.** One tailoring costs about $0.23 to serve, a fair price for a user who sees
the product work. Keep `CVGS_REQUIRE_VERIFIED_EMAIL` on in production, so one person cannot
open accounts for free tailorings.

**Payments: for a global product, consider a merchant of record** (Paddle, Lemon Squeezy:
about 5% + $0.50 a charge). It costs a little more than PayPal's domestic rate and about the
same as its international one, and it collects and remits VAT and sales tax in every country,
which PayPal leaves to you.

These recommendations are specified, not yet applied, in the OpenSpec change
`pricing-revision` (order 101), which lists every place a price or an allowance appears.

## 7. Affiliates

An affiliate earns a share of what a referral pays. The commission is taken from the price the
customer pays, before payment fees.

**At today's prices, 30% is too much.** Profit per Pro subscriber per month with a 30%
commission, current allowances (150 tailorings, 200 translations), cold prices:

| Term      | 25% use | 50% use | 100% use    |
| --------- | ------- | ------- | ----------- |
| Monthly   | $13.22  | $7.03   | **−$5.34**  |
| Quarterly | $8.89   | $2.70   | **−$9.67**  |
| Annual    | $7.68   | $1.50   | **−$10.88** |

On credits at $0.39, 30% leaves $0.02 a credit (6%).

**With the recommended pricing (§6)**, profit per Pro subscriber per month by commission rate:

| Term, use       | No commission | 20%        | 25%        | 30%          |
| --------------- | ------------- | ---------- | ---------- | ------------ |
| Monthly, 25%    | $24.36        | $18.37     | $16.87     | $15.37 (51%) |
| Monthly, 50%    | $20.32        | $14.33     | $12.84     | $11.34 (38%) |
| Monthly, 100%   | $12.25        | $6.26      | $4.77      | $3.27 (11%)  |
| Quarterly, 25%  | $18.89        | $14.10     | $12.91     | $11.71       |
| Quarterly, 50%  | $14.86        | $10.07     | $8.87      | $7.67        |
| Quarterly, 100% | $6.79         | $2.00      | $0.80      | **−$0.40**   |
| Annual, 25%     | $15.16        | $11.17     | $10.17     | $9.17        |
| Annual, 50%     | $11.12        | $7.13      | $6.13      | $5.14        |
| Annual, 100%    | $3.05         | **−$0.94** | **−$1.94** | **−$2.93**   |

Profit per credit by commission rate, recommended credit prices:

| Purchase      | No commission | 20%   | 25%   | 30%   |
| ------------- | ------------- | ----- | ----- | ----- |
| 10 for $7.00  | $0.44         | $0.30 | $0.27 | $0.23 |
| 25 for $15.00 | $0.37         | $0.25 | $0.22 | $0.19 |
| 60 for $30.00 | $0.29         | $0.19 | $0.16 | $0.14 |

**Recommended terms.** A flat 30% for the life of every subscription, as the affiliate page
promises today, loses money on the annual term whenever a referral uses most of the allowance,
and pays the annual commission up front ($71.82 on day one at 30% of $239.40). Rate by what was
bought instead, and cap the duration:

| The referral buys        | Commission | Paid on                              | Profit, typical use           |
| ------------------------ | ---------- | ------------------------------------ | ----------------------------- |
| Pro, monthly             | **30%**    | each payment in the first 12 months  | $11–15 a month per subscriber |
| Pro, quarterly or annual | **20%**    | payments in the first 12 months      | $7–14 a month                 |
| Credits                  | **25%**    | each purchase in the first 12 months | $0.16–0.27 a credit           |

- **Attribution:** a purchase counts when it is made within **60 days** of the referral first
  following the link. Nothing is paid outside the window (today's page offers 5% after day 60;
  with no tracking, that tier cannot be verified).
- **12 months, not for life.** A job search usually ends within months, so the cap rarely
  bites; it bounds the liability of a long-lived subscription.
- **Paid on money actually kept:** net of refunds and chargebacks, held 30 days (the refund
  window) before it is payable, paid monthly by PayPal once it reaches **$50**.
- **Paid conversions only.** No commission on a free sign-up; free accounts are easy to farm.
- **No self-referral, and no bidding on the brand name** in search ads or listing on coupon
  sites.

With these terms an affiliate-referred Pro subscriber at normal use earns $11–15 a month,
against $20–24 unreferred. That is a good price for a customer who would not have arrived
otherwise, and every term stays profitable at typical use.

**Tracking.** The product has no referral tracking; the programme runs by hand. The common
affiliate tools (Rewardful, FirstPromoter, Tolt) integrate mainly with Stripe and Paddle, with
limited PayPal support, so automating payouts either follows a move to a merchant of record or
needs referral codes, attribution and a commission ledger built into the product (its own
change and capability).

## 8. Re-measuring

1. **Model cost.** Run the benchmark (`docs/ai-benchmark/README.md`). It is paid, so the owner
   approves the budget first. §2 is its longest case, `senior-accountant`.
2. **Real usage.** Read the `usage` collection's counters per plan: the share of each allowance
   actually used replaces the 25/50/100% columns.
3. **Infrastructure.** GCP Billing → Reports, grouped by service, replaces §4's estimates.
4. **Model spend.** Anthropic console → Cost, against runs in the same period, confirms §2.
