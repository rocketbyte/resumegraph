# job-search-insights

## Why

Six weeks into a search a candidate wants to know whether what they are doing works: how many
applications get any answer, where they stall, whether the salary they ask for is in the range they
are offered — and, for this product, whether the resumes it tailored did better than the ones it
did not. The tracker holds every fact needed to answer, with dates the server stamped (#122). This
change answers, honestly: counts with their denominators, nothing shown on too few cases to mean
anything, and no figure the data cannot carry.

## What Changes

- **An Insights view on Applications** (`?view=insights`, beside Board and List), over a chosen
  period (last 30 days, 90 days, all time), counting applications by applied date.
- **The funnel**: how many applications reached Applied, Screening, Interviewing, Offer and
  Accepted, with the step-to-step rate.
- **Response**: the share of applications that got any answer (moved past Applied, or were
  rejected) and the median days from applying to that answer; the share still waiting.
- **Activity**: applications per week for twelve weeks, against a **weekly goal** the candidate can
  set.
- **Where they came from**: response rate by source.
- **Tailored or not**: response rate for applications sent with a tailored resume (a linked run with
  a posting) against those without — shown only when both groups have at least five applications,
  with both counts printed.
- **Salary**: per currency and period, each application's posted range, asked amount and offer on
  one axis, so the candidate can see where their ask sits. Never summed or averaged across
  currencies.
- **Small numbers are labelled, not hidden away or dressed up**: any rate over fewer than five
  applications is shown as the raw count ("2 of 3") and never as a percentage.

## Capabilities

### New Capabilities

- `job-search-insights`: the derived measures of a job search and the Insights view.

### Modified Capabilities

None. The weekly goal is a new preference held with the user's profile, specified here because it
exists only for this view.

## Impact

- `libs/core`: `insights.ts` — `deriveInsights(summaries, now, tz, period)`, pure, over
  `ApplicationSummary` (stage history, applied date, source, compensation, document links), and the
  `MIN_SAMPLE = 5` rule; `weekly_application_goal` on the user profile schema.
- `apps/api`: `GET /insights?period=&tz=` — reads the owner's summaries (active and archived; an
  archived application still happened) and returns the derived figures. Nothing is stored.
  `PATCH /me` accepts the goal.
- `apps/web`: `features/insights/` — funnel, response, weekly bars, source table, salary strip
  plot; each chart in hand-written SVG with a data table alternative; the goal setting.
- **PII.** Nothing new is stored but the goal (a number). The response carries aggregates and, for
  the salary plot, per-application figures with role and company — the owner's own data, the same
  exposure as the list view. Analytics record that the view was opened and the period, never a
  figure.
- **Zero LLM spend.**

## Non-goals

- Benchmarks against other candidates or market salary data. Comparing a candidate to other
  people's private searches is a privacy decision, and market data is a licence; neither is here.
- Currency conversion.
- Exports of the insights (the list view and the data export already give the rows).
- Advice derived from the figures ("apply to more referrals"). The figures are shown; the reading is
  the candidate's.
