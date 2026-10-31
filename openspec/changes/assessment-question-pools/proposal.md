# assessment-question-pools

## Why

An assessment is twelve questions, and a retake serves the same twelve. A second attempt then
measures memory of the paper, not the skill, so a score says less each time. Synapset can now keep
a long-lived pool per topic, audience, tone and difficulty and serve it in slices behind a cursor
the consumer holds, so questions are written once and shared rather than paid for per take.

## What Changes

- **Papers come from a pool.** The adapter asks `POST /v1/pools/next` for twelve questions from a
  pool of up to 100, instead of one fixed assessment per topic.
- **A cursor per account, topic and language.** It is stored on the result, moved only by grading and read
  from the provider's stored paper, so a client cannot choose its place and a reload keeps the same
  paper.
- **Retakes look natural.** Two to four earlier questions are mixed into each retake. A spent pool
  is drawn at random.
- **Nothing is built until Start.** Opening a topic reads our own list and asks the service nothing.
  Start shows the questions being built, then opens the take. Synapset writes a small chunk only
  when a cursor reaches the end of what exists, never the whole pool up front.
- **The page says what the test is.** Question types, audience, tone and language are listed on it.
- **The candidate picks the language.** Eight are offered, starting from the app's language. Each
  has its own pool and its own cursor, so a language shares no cap with another.
- **A brief per kind of skill.** A skill's profile group decides technical, interpersonal or
  general, and that picks fixed wording and question types (conceptual, scenario, applied,
  troubleshooting). The group's name stays here.
- `AssessmentProvider.prepare` takes a request object. `ASSESSMENT_STYLE` is removed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `skills-assessments`: retakes, the stored cursor, what the service receives.

## Impact

- `libs/core`: `assessment.ts`, `ports/assessment-provider.ts`, `retention.ts`.
- `apps/api`: `adapters/synapset-assessments.ts` (still owned by `skills-assessments-core`),
  `routes/assessments.ts`, `README.md`.
- `apps/web`: `features/assessments` (Start-only preparing, the details list, the language picker,
  Retake asks for the next paper), `api/assessments.ts`, `messages/{en,es}.json`.
- **Needs Synapset's pools deployed first.** A deployed API calling an older Synapset answers `404`
  on `/v1/pools/next`, which the page shows as the service being busy.
- **Personal data.** Retention and deletion do not change: the cursor sits on
  `assessment_results`, is erased with the result or the account, and holds positions only. The
  service gains a fixed brief, the cursor and the attempt number, none of which identify anyone.
  No resume text, account id or group name is sent. `DATA_INVENTORY` is updated.
- No model call of ours and no allowance. Synapset's generation is on-demand and its cost falls as
  the pool fills; the rate limits stay.
- Topics in progress keep working: a paper already served still grades, and records without a
  cursor start at the beginning of the pool.

## Non-goals

- More questions per take. A take stays twelve questions and twelve minutes.
- Arabic. Synapset supports it, but the take screens do not yet lay out right to left.
- A score per language. A topic keeps one record, whichever language it was taken in.
- Setting how long questions live, or the pool's real ceiling. Those are Synapset's configuration.
- Tailoring questions to a candidate. Pools are shared, so nothing personal can shape them.
