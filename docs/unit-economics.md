# Unit economics

What each action costs to serve, what each plan earns after every cost, what the platform
costs to keep running, and what the prices should be. Measured and priced on 2026-09-26.
Capacity and rate limits are in `docs/production-capacity.md`.

> **Re-check these numbers** when a prompt, a model, a price, a plan or the infrastructure
> changes. Section 8 says how.

## 1. What is assumed

| Input                   | Value used                                                                     | Confirm at                     |
| ----------------------- | ------------------------------------------------------------------------------ | ------------------------------ |
| Sonnet 5 price          | $3 / $15 per million input / output tokens (**unconfirmed**)                   | Anthropic console → Cost       |
| Haiku 4.5 price         | $1 / $5 per million input / output tokens                                      | Anthropic pricing page         |
| Prompt cache            | writes 1.25× input, reads 0.1× input, 5-minute lifetime                        | Anthropic pricing page         |
| Cloud Run (us-central1) | $0.000024 per vCPU-second, $0.0000025 per GiB-second, while a request runs     | GCP pricing; Billing → Reports |
| Firestore (`nam5`)      | $0.06 per 100k reads, $0.18 per 100k writes; free: 50k reads, 20k writes a day | GCP pricing                    |
| PayPal                  | 3.49% + $0.49 a charge (US standard); **+1.5% on international payments**      | PayPal account → fees          |

Every figure below scales with the Sonnet 5 price. The writer and the gap analyst are
Sonnet 5; everything else is Haiku 4.5.

## 2. What an action costs

Measured on the longest real resume in production (1,443 words) and the posting it was
tailored to (751 words), each scenario run once through the production adapter and prompts:
import, a tailoring with three interview answers twice (cold cache, then warm), a cover
letter, a merge into the career profile, and translations to Spanish (a template language) and
French (not one, so section names are translated too).

| Action                | Model calls                                                | Model  | Infra   | **Total**  |
| --------------------- | ---------------------------------------------------------- | ------ | ------- | ---------- |
| Import a resume       | `profile_structurer` (Haiku)                               | $0.021 | $0.0003 | **$0.021** |
| Tailoring, cold cache | `job_analyst` (Haiku), `gap_analyst` and `writer` (Sonnet) | $0.147 | $0.004  | **$0.151** |
| Tailoring, warm cache | same                                                       | $0.109 | $0.004  | **$0.113** |
| Cover letter          | `cover_letter` (Sonnet)                                    | $0.037 | $0.0005 | **$0.038** |
| Add to career profile | none: the matching rules settled every entry               | $0     | $0.0001 | **≈ $0**   |
| Translation           | `resume_translator` (Haiku)                                | $0.010 | $0.0004 | **$0.011** |
| PDF export            | none (renderer, 2 GiB, a few seconds)                      | $0     | $0.0003 | **≈ $0**   |

- **Cold is today's normal.** A cache entry lives five minutes, so the shared head of each
  prompt stays warm only while someone else is tailoring. Warm is the price at steady traffic.
- **The writer is 60% of a tailoring.** Output length is the lever; input barely matters.
- **Infrastructure is about 3% of a tailoring.** The long-work instance (1 vCPU, 1 GiB) is
  held for about 150 s, which costs $0.004 even with nothing else sharing it. Firestore is a
  few dozen operations: $0.0001.
- A career-profile addition that the rules cannot settle sends the rest to `profile_merger`
  (Sonnet). Not measured; expect a few cents.

## 3. What a plan earns, per account per month

Current prices and allowances (`libs/core/src/lib/plans.ts`). "Use" means the share of every
allowance used, all of it on tailorings (a cover letter costs a quarter as much), plus one
import. Cold-cache prices; the warm-cache column is profit at 100% use once traffic is steady.

| Plan              | Price/mo | Payment fee | Use  | Model  | Infra | **Profit** | Margin | Warm, 100% |
| ----------------- | -------- | ----------- | ---- | ------ | ----- | ---------- | ------ | ---------- |
| Pro, monthly      | $29.95   | $1.54       | 25%  | $6.03  | $0.17 | **$22.21** | 74%    |            |
|                   |          |             | 50%  | $12.05 | $0.35 | **$16.02** | 53%    |            |
|                   |          |             | 100% | $24.08 | $0.69 | **$3.65**  | 12%    | $9.29      |
| Pro, quarterly    | $22.95   | $0.96       | 25%  | $6.03  | $0.17 | **$15.78** | 69%    |            |
|                   |          |             | 50%  | $12.05 | $0.35 | **$9.59**  | 42%    |            |
|                   |          |             | 100% | $24.08 | $0.69 | **−$2.78** | −12%   | $2.86      |
| Pro, annual       | $20.95   | $0.77       | 25%  | $6.03  | $0.17 | **$13.97** | 67%    |            |
|                   |          |             | 50%  | $12.05 | $0.35 | **$7.78**  | 37%    |            |
|                   |          |             | 100% | $24.08 | $0.69 | **−$4.59** | −22%   | $1.05      |
| Starter (retired) | $20.00   | $1.19       | 100% | $4.94  | $0.14 | **$13.74** | 69%    |            |
| Free              | $0       | —           | 100% | $0.22  | $0.01 | **−$0.23** | —      |            |

Pro allowances: 150 tailorings or cover letters, 200 translations, 150 profile additions.
Free: 1 tailoring or cover letter, 5 translations, 5 profile additions.

**Credits** (one credit = a tailoring and its cover letter, $0.19 cold to serve):

| Purchase                 | Price  | Per credit | After fee | **Profit per credit** | Margin |
| ------------------------ | ------ | ---------- | --------- | --------------------- | ------ |
| 10 credits (the minimum) | $3.90  | $0.39      | $0.327    | **$0.139**            | 36%    |
| 40 credits               | $15.60 | $0.39      | $0.364    | **$0.176**            | 45%    |

**Reading it:**

- **Pro is very profitable at realistic use** (a job search is tens of applications a month,
  not 150): 37–74% margin at a quarter to half of the allowance.
- **Pro loses money on the quarterly and annual terms when someone uses the whole
  allowance** on long resumes before traffic warms the cache. The allowance, not the price, sets
  that ceiling.
- **The $0.49 fixed fee is 16% of a 10-credit purchase**, which is why the smallest credit
  purchase earns the least.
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

**Break-even is one subscriber.** A single Pro account at a quarter of its allowance earns $14–22
a month, which covers every fixed cost above. Past that, fixed costs are noise: at 1,000
tailorings a month the infrastructure is about $4 against $110–150 of model calls.

**What a scale scenario looks like** (cold prices, current plans): 100 Pro monthly subscribers
using 40% of their allowance, plus 1,000 Free accounts each using their one tailoring:

| Line                           | Monthly    |
| ------------------------------ | ---------- |
| Pro revenue after payment fees | $2,841     |
| Pro model and infra            | −$992      |
| Free accounts                  | −$232      |
| Fixed                          | −$22       |
| **Profit**                     | **$1,595** |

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

1. **Model cost.** Run the scenarios through the production adapter with a recording wrapper
   around `LlmPort` (every call returns `inputTokens`, `outputTokens`, `cacheReadTokens` and
   `cacheWriteTokens`), on a long real resume, once cold and once warm. Price each call with §1.
   Delete the probe and any copy of the resume afterwards.
2. **Real usage.** Read the `usage` collection's counters per plan: the share of each allowance
   actually used replaces the 25/50/100% columns.
3. **Infrastructure.** GCP Billing → Reports, grouped by service, replaces §4's estimates.
4. **Model spend.** Anthropic console → Cost, against runs in the same period, confirms §2.
