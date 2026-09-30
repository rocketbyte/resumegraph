# Design — marketing-career-profile-story

## The page's story

| Section                              | The reader's question          | Its job                                                         |
| ------------------------------------ | ------------------------------ | --------------------------------------------------------------- |
| Hero                                 | What is this?                  | The promise, and the product working                            |
| Problem                              | Do I need it?                  | Name the problem; point at the demo step that fixed each part   |
| How                                  | Is it much work?               | Three steps, about ten minutes                                  |
| Proof                                | Will it lie about me?          | Nothing invented; gaps reported                                 |
| **Career profile**                   | **Do I start over next time?** | **No: the next application starts from everything you've done** |
| Templates → Included → Pricing → FAQ | What do I get, for what?       | What the price buys                                             |

The career profile follows the proof because it is the same honesty — nothing invented, the
candidate chooses what stays — applied across every application.

## Problem section

`fix` holds indexes into `heroDemo.steps`, so the tags use the demo's words and cannot name a step
that does not exist (tested). The before-and-after is `heroDemo.rewrite.pairs[0]`, not a second
copy of it.

## Career profile band

A panel band, beside the plain proof band. The mock is `aria-hidden`; the three points carry the
meaning. Its first role is tinted and sourced "From your answers" to show what the profile gains
from a match.

## Verified claims

| Claim                                            | Where the product does it                                     |
| ------------------------------------------------ | ------------------------------------------------------------- |
| The first match starts the profile               | `apps/api/src/routes/runs.ts` (enrichment creates the record) |
| Later answers are offered; the candidate chooses | `AddToProfileAction.tsx` ("you decide what stays")            |
| Older resumes merge without invention            | `profile-ingestion` (#41): merge output is identifiers only   |
| The next application starts from it              | `TailorWorkspace.tsx`: the intake defaults to the record      |
| On the free plan, kept until deleted             | Free plan in `plans.ts`; privacy policy retention             |

## Rejected

- **"Free forever"** — `inactive-account-expiry` (#97) will delete accounts inactive for 24 months.
- **"Never write your resume again"** — the candidate still answers and may edit; the honest form
  is "not from a blank page".
