# skills-assessments-core — Design

## Context

- `skills-assessments-soon` (#145) added the Assessments row and an announcement page.
- Synapset (`rocketbyte/synapset`) is our assessment service. `POST /v1/assessments {topic, style,
questionsPerLevel}` returns `200 {assessment}` when the topic is cached, or `202 {jobId}` with
  `Retry-After` while it is generated. Repeating the POST returns `200` once the topic is ready.
  `GET /v1/assessments/{id}` serves questions without answers (`{i, q, o[4], d}`, where `d` is 1
  easy, 2 medium, 3 hard). `POST /v1/assessments/{id}/grade {answers}` returns
  `{score, total, results: [{i, correct, a, e}]}`. Keys are server-to-server
  (`Authorization: Bearer synapset_sk_…`), scoped `assessments:read|write|grade`. Errors are RFC
  9457 problem documents with a `code`; `429` and `503` carry `Retry-After`.
- The career profile (`career-profile.ts`) holds a `ResumeObject` whose `skills` are groups of
  items. That is where a candidate's claimed skills live.
- Upgrade and Checkout render outside the shell by an early return in `ShellLayout`. That is the
  existing pattern for a full-screen screen.
- The public page (`share/SharePage.tsx`) reads one response, `GET /public/resumes/:link`, which
  is built from a frozen copy.

## Goals / Non-Goals

**Goals:** a dependable take flow (no lost answers, no double grading, clear waiting and failure
states), topics that match what the candidate claims, an honest score, and a public score only by
choice.

**Non-Goals:** see the proposal. In particular there are no text or code answers yet, no
proctoring, and no topics invented by a model.

## Decisions

### 1. Topics are the profile's skills, normalised in core

`assessmentTopics(profile)` in `libs/core` flattens `skills[*].items`, trims them, and drops
empties and items over 60 characters (a sentence is not a topic). It deduplicates by a **topic
key** (lower-cased, whitespace-collapsed, accents folded) and keeps the first spelling. It caps the
list at 40 topics in profile order.

The key identifies a topic everywhere: in the record, in the URL (as a slug, the key with
non-alphanumerics replaced by `-`) and in what Synapset is asked for. A slug collision within one
profile keeps the first topic.

A topic page for a slug that is no longer in the profile still shows the stored result, if any,
with Retake. A skill removed from the profile does not erase a score the owner earned.

_Alternative rejected:_ asking a model to extract topics from roles and bullets. It costs tokens,
needs the metering gate, and can name skills the candidate never claimed.

### 2. One port, one adapter, and nothing about the candidate leaves

```ts
interface AssessmentProvider {
  prepare(
    topic: string,
  ): Promise<
    | { status: 'ready'; assessment: AssessmentPaper }
    | { status: 'pending'; retry_after_s: number }
  >;
  grade(
    assessment_id: string,
    answers: (number | null)[],
  ): Promise<AssessmentGrading>;
}
```

- `AssessmentPaper` is `{ id, topic, questions: [{ i, prompt, options, kind: 'single', level }] }`.
  The adapter maps Synapset's `q/o/d` to these names, so the rest of the system never sees the
  provider's wire format.
- `prepare` sends `{topic, style: ASSESSMENT_STYLE, questionsPerLevel: 4, locale: 'en'}`.
  `ASSESSMENT_STYLE` is a constant ("Practical, scenario-based questions for professionals
  preparing for a job's technical screening"), part of Synapset's cache key, so every account
  shares the same cached assessments. **No `context`**: anything from the resume would be both
  PII and a cache miss per user.
- Four per level gives **12 questions** (4 easy, 4 medium, 4 hard), about 12 minutes.
- Errors map to domain errors: a timeout, `5xx` or `503 generation_capacity_exhausted` becomes
  `AssessmentUnavailableError` (with `retry_after_s`); a job `topic_rejected` becomes
  `AssessmentTopicRejectedError`; `404` on grade (the assessment expired) becomes
  `AssessmentExpiredError`. A `401` or `403` is a misconfiguration, so it is reported and surfaced
  as unavailable. Each is a new error class with an explicit branch in `onError`. Only
  `AssessmentTopicRejectedError` joins `EXPECTED_OUTCOMES`.
- The adapter uses `fetch` with a 10 s timeout. It does not retry; the client's wait loop is the
  retry.
- Without `SYNAPSET_URL`/`SYNAPSET_API_KEY` the composition uses `unavailableAssessmentProvider`,
  which always throws `AssessmentUnavailableError`. Dev can point at Synapset dev with its own
  key. Tests use a fake provider.

### 3. Waiting for a topic is the client's loop, bounded

`POST /assessments/prepare {topic_key}` resolves the topic from the owner's profile, or from their
stored result for a removed skill, and calls `prepare`. It returns `200 {paper}` with options
**and without answers** (the provider never sends them before grading), or `202 {retry_after_s}`.
The topic page shows "Preparing your questions…" and asks again after `retry_after_s`, clamped to
3–30 s, for at most 3 minutes. After that it shows a failure with Try again.

The rate limit `assessment_prepare` counts every call: 60 per hour, enough for a topic's wait plus
several topics.

### 4. Grading is server-side and idempotent per attempt

The client sends `POST /assessments/grade {topic_key, assessment_id, attempt_id, answers,
duration_s}`. `attempt_id` is a client UUID minted at Start.

- The server checks the answers' length against the paper's question count, served by `prepare`
  from cache. It grades through the provider, then updates the record in a transaction: `latest`
  is set, `best` is replaced when this score is higher, `attempts` increments, and
  `last_attempt_id` is stored.
- Repeating a grade with the same `attempt_id` (a double click, or a retry after a lost response)
  does not count a second attempt or change the record. It grades again for the review, because
  grading is free and deterministic, and the review is never stored.
- `duration_s` is the client's timer, clamped to 0–4 h. It is shown, never trusted for anything
  else.
- The response carries `{score, total, percent, by_level: {easy, medium, hard: {score, total}},
review: [{i, correct, answer, chosen, explanation}], record}`.
- The rate limit `assessment_grade` is 30 per hour.
- A grade that fails is reported as `assessment.grade` with `retry: 'resend'`, because the app
  still holds the answers. The results screen offers Try again, which resends the same
  `attempt_id`.

### 5. The record: one per account and topic

`assessment_results/{owner_id}__{topic_key_hash}`:

```
{ owner_id, topic_key, topic, attempts,
  best:   { score, total, percent, taken_at, duration_s },
  latest: { score, total, percent, taken_at, duration_s, attempt_id },
  public: boolean, updated_at }
```

- No answers, no questions, no assessment id. A record cannot be used to rebuild what the
  candidate chose.
- Retention: until the owner deletes the topic's result (`DELETE /assessments/:topic`), or the
  account. Account deletion erases it (an eraser in the inventory, enforced by type).
- `public` is flipped by `PUT /assessments/:topic/visibility {public}`.

### 6. Published scores are read live, never copied

`GET /public/resumes/:link` already resolves the share. It also reads the owner's records with
`public = true` (`listPublic(owner_id)`, at most 12, ordered by best percent) and adds
`assessments: [{topic, percent, taken_at}]`.

The scores are deliberately **live**, not frozen with the copy. Turning a topic off must take it
off every link at once, and a better score should show without re-publishing the resume. The
response carries no owner id or record id. The public endpoint's existing per-address limit
covers the extra read.

### 7. Web: two full-screen routes, a reducer, and a registry

- `/assessments` stays in the shell. It shows the topic grid: each card has the topic, the best
  score as a small ring or "Not taken", the attempt count, and a public badge.
- `/assessments/:slug` and `/assessments/:slug/take` render **outside the shell** in
  `ShellLayout`'s early return, like `/upgrade`. They are one component, `AssessmentFlow`, with
  phases `intro → preparing → taking → grading → results`, so the paper prepared on the intro
  page carries into the take without a second fetch. Deep-linking to `/take` starts at the intro,
  because a fresh start needs a paper.
- The take state is a **reducer** (`takeReducer`): `{attempt_id, paper, index, answers,
started_at}`. It is pure, so it is unit-tested. It is persisted to `sessionStorage` under the
  attempt (wrapped in try/catch), so a reload resumes the same attempt with the timer continuing
  from `started_at`. Leaving mid-take (Back to topic, browser back) asks first.
- **Answer registry:** `ANSWER_COMPONENTS: Record<QuestionKind, AnswerComponent>` maps
  `single → RadioAnswer` and `multiple → CheckboxAnswer`. A question of a kind without a
  component is shown as unsupported and skipped, never crashing the take. `QuestionKind` is a
  core enum, so adding `text` or `code` is one schema value and one component.
- **Layout:** top bar with Back to topic, the topic name and the timer (`mm:ss`,
  `role="timer"`, not announced every second). Under it a progress bar (`aria-valuenow`),
  "Question 3 of 12" and a level chip. The question sits in a centred card with large options as
  full-width selectable rows, keyboard-operable (arrows within the group, Enter for Next). A
  sticky bottom bar holds Back and Next. Next is disabled until the question is answered; Finish
  replaces it on the last question. A one-line "You can't change answers after finishing" note
  sits by Finish.
- **Results:** a large animated score ring (count-up, reduced to a static ring under
  `prefers-reduced-motion`), a verdict by band (≥ 85 "Excellent", ≥ 70 "Strong", ≥ 50 "Good
  foundation", else "Keep practising"), easy, medium and hard bars, the time, and a "Show on my
  public resume" switch. A collapsible review lists every question with the chosen and correct
  answers and the explanation. Retake starts a new attempt (a new `attempt_id`, the same cached
  paper). Done returns to `/assessments`. A modest burst of the existing celebrate motion plays
  at ≥ 85, and nothing plays under reduced motion.
- **Public page:** a **Verified skills** panel beside the paper on wide screens and above it on
  narrow ones. It has the topic, a percent ring and "Taken on Resume Graph · Mar 2027". It shows
  only when `assessments` is non-empty.

### 8. Observability and failures

- Processes `assessment.prepare` (not retryable by the server; the client waits) and
  `assessment.grade` (`retry: 'resend'`). Failure records hold the topic key's hash, never the
  topic or answers.
- Tracer step names are `assessment.prepare` and `assessment.grade`. Span attributes are
  `topic_hash`, `match` and `status` only.

## Risks / Trade-offs

- **Synapset dev is the only deployment** → production assessments depend on a dev service.
  Mitigation: the key and URL are config. Production is a config change once Synapset production
  exists, and until then the deployed app can be left unconfigured (the section says
  unavailable).
- **First request for a rare topic waits 10–60 s** → the topic page shows it plainly, the wait is
  bounded, and the Start button only enables once ready. Common topics are cached across all
  accounts.
- **Answers are graded by a third-party key holder we run** → Synapset stores no answers. We
  state it in the processors list.
- **Scores can be gamed by retaking** → best score with an attempt count. Published as "taken on
  Resume Graph", never as a certification.
- **Assessment expiry** (30 days in Synapset): a paper can expire mid-take → grade returns
  `AssessmentExpiredError`, and the results screen explains it and offers a fresh start. The
  answers are lost, which is rare and stated honestly.

## Migration Plan

New collection and routes only. Deploy order: set `SYNAPSET_API_KEY` (Secret Manager) and
`SYNAPSET_URL` (`.env.deploy`) before the deploy that binds the secret. A bound secret must
exist. Rollback is the previous deploy, and the records are inert without the routes.

## Open Questions

None blocking. Synapset production and multi-answer questions are follow-ups.
