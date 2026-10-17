# job-search-insights — Design

## Definitions (one place: `libs/core/src/lib/insights.ts`)

| Measure          | Definition                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------- |
| In period        | `applied_at` within the period (Saved-only applications are excluded: they were not sent) |
| Reached stage S  | `stage_history` contains S or any later pipeline stage                                    |
| Responded        | reached Screening, or has a history entry for `rejected` after `applied`                  |
| Days to response | days from `applied_at` to the first history entry that makes it Responded; median         |
| Waiting          | in Applied now and not Responded                                                          |
| Tailored         | links a resume whose run has a posting (from #125's links + the run summary's origin)     |
| Source           | `source`, with absent grouped as "Not recorded"                                           |

`withdrawn` is not a response from the employer and counts as neither responded nor waiting; it is
shown in the funnel's closed breakdown. `no_response` is not responded.

**MIN_SAMPLE = 5.** Any rate whose denominator is below five is returned as `{ n, of }` with no
`rate` field at all, so a client cannot render a percentage by mistake. The tailored comparison is
returned only when both groups reach five.

## Response

```ts
Insights = {
  period: '30d' | '90d' | 'all'
  applied: number
  funnel: { stage: PipelineStage; reached: number; rate_from_previous?: number }[]
  closed: { rejected: number; withdrawn: number; no_response: number }
  response: Rate & { median_days?: number; waiting: number }
  weekly: { week_start: string; applied: number }[]          // 12 weeks, owner's zone, locale week start
  goal?: number
  by_source: ({ source: ApplicationSource | 'unknown' } & Rate)[]
  tailored?: { tailored: Rate; not_tailored: Rate }
  salary: { currency: string; period: PayPeriod;
            points: { application_id; title; company; posted_min?; posted_max?; asked?; offer_base? }[] }[]
}
Rate = { n: number; of: number; rate?: number }               // rate present only when of >= 5
```

## The view

```
Applications   [Board | List | Insights]                         Period [30 days ▾]

 31 applied · 12 responded (39%) · median 6 days to an answer · 14 waiting
 ┌ Funnel ───────────────────────────────┐  ┌ This week  3 / 5 goal ┐
 │ Applied       31 ███████████████████  │  │ ▂▃▅▂▆▇▃▂▄▅▃▂ (12 wks)  │
 │ Screening     12 ███████       39%    │  └───────────────────────┘
 │ Interviewing   6 ███▌          50%    │
 │ Offer          2 █             2 of 6 │  ← small denominator: count, no %
 └───────────────────────────────────────┘
 ┌ Tailored resumes ─────────────────────┐  ┌ By source ─────────────┐
 │ Tailored     9 of 18 answered (50%)   │  │ Referral   4 of 5 (80%)│
 │ Not tailored 3 of 13 answered (23%)   │  │ Job board  6 of 22 (27%)│
 └───────────────────────────────────────┘  └────────────────────────┘
 ┌ Salary · EUR per year ─────────────────────────────────────────────┐
 │ Acme      ├──────●──────┤  ◆ asked  ★ offer                        │
 │ Globex        ├────◆─┤                                              │
 └────────────────────────────────────────────────────────────────────┘
```

- Charts are SVG, drawn in-house (bars, a strip plot), following the `dataviz` skill at
  implementation time for palette and marks; every chart has a "View as table" toggle with the same
  numbers, and figures are text, not only lengths.
- The tailored card states the comparison and nothing more: no "2× better" headline, because the
  groups are self-selected (candidates tailor for jobs they want more) and the product does not
  claim a causal effect its data cannot show. A one-line note says so.
- Below the minimum sample, the tailored card reads "Shown once you have 5 applications each way
  (now 3 and 2)."
- Empty period: "No applications sent in the last 30 days" with the period switch.

## The goal

`weekly_application_goal?: 1..100` on `UserProfile`, set from the This week card ("Set a goal").
Unset, the card shows the weekly bars without a target line.
