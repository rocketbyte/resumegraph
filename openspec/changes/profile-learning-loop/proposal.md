# profile-learning-loop

## Why

After #42 the record grounds every run — and **nothing writes to its evidence log**.
#39 defined it, #40 does not fill it, #41 merges resumes rather than answers, and
#42 reads it and finds it empty. The one thing the product collects that exists
nowhere else — the candidate's own words about what they have actually done — is
still filed under the run that asked for it and read by nothing afterwards.

So the interview keeps re-asking. A candidate who explained, in December, how they
led a migration across four services is asked about it again in January, because the
December answer lives on a December run. Every job costs the candidate the same
explanations, and the product's most expensive asset — truth acquired from a human
instead of guessed — is thrown away at the end of each transaction.

This is the change that closes the loop. It is also the change that makes those
answers **outlive the run that collected them**, which is a real change in retention
and is treated as one rather than slipped in as an implementation detail.

## What Changes

- **Confirmed answers become evidence on the record.** When a run finishes, the
  answers the candidate gave are added to their career record's evidence log —
  verbatim, with the question each answered and the run it came from. Nothing is
  rewritten on the way in; that rule is #39's and it is not relaxed here.

- **Nothing model-written enters the record.** The tailored resume's bullets are the
  writer's prose, and they stay on the run. A candidate who wants a finished resume
  folded into their record can do it through #41's ingestion, with its review. This
  change writes only what the candidate typed themselves.

- **The candidate is told, at the moment it happens.** The review step says which
  answers were added and links to the record. Capture that is invisible is capture
  that was not consented to, however defensible it is.

- **Every entry is individually deletable**, from the record's own screen, listed
  with its question, its date and the run it came from. And there is one switch, in
  settings, to stop capturing entirely — leaving the interview exactly as it is today.

- **The interview says why it is shorter.** When the record already answers a
  requirement, no question is generated — that already follows from #42's grounding —
  and the interview now **states** it: how many requirements the record already
  covered, and which. A flow that silently got shorter reads as a flow that lost
  something.

- **Retention is stated where it changes.** An answer previously lived on a run and
  shared its lifetime. On the record it is kept until deleted. That sentence appears
  on the review step's disclosure, on the record's screen, and in #28's scope.

## Capabilities

### New Capabilities

None. This change connects capabilities that already exist.

### Modified Capabilities

- `career-profile`: the evidence log gains a writer, and entries gain a lifecycle —
  listed, attributable, and individually removable.
- `tailoring-ux`: the review step discloses what was captured; the interview states
  what the record already covered.
- `global-resume`: evidence is listed and manageable on the record's screen.
- `user-preferences`: one switch to stop capturing.

## Impact

- **Code**: `apps/api/src/routes/runs.ts` (capture on completion), `libs/core`
  (evidence construction from a run's answers, and the preference), `apps/web` — the
  review step's disclosure, the interview's coverage statement, the record screen's
  evidence list, and the settings switch.
- **API**: no new endpoint. Capture happens on the existing completion path; deletion
  goes through `PUT /career-profile`, which already replaces the record wholesale.
- **LLM cost**: **zero.** No prompt, node, model call, or call site is added. The
  interview gets **shorter** as the record fills, which reduces the interview's own
  cost and the writer's input — this change most likely **saves** tokens, and the
  saving is a consequence rather than the goal.
- **PII**: this is the change's real weight. Interview answers are the densest
  personal data the product holds — freeform text about a specific person's working
  life — and this change moves them from a record that expires to one that does not.
  Handled by making it visible at the moment of capture, itemized and individually
  deletable afterwards, switchable off before the fact, and never automatic for
  anything the candidate did not personally type. Answers remain owner-scoped, never
  listed, never in a span or a log line. `pii-retention-deletion` (#28) gains the
  statement that evidence on the record is retained on the record's terms, not the
  run's.
- **Depends on**: #39 (the log), #40 (the screen it is managed on), #42 (the reader
  that makes filling it worth anything).

## Non-goals

- **No writer output in the record.** Model-written prose reaches the record only
  through #41's explicit, reviewed ingestion of a finished run — never as a side
  effect of finishing one.
- **No re-asking suppressed by a rule of our own.** The interview shortens because
  `gap_analyst` scores a fuller source, which is #42's mechanism working. This change
  adds no list of "questions already asked" and no matching between questions across
  runs — that would be a second, weaker judgement of coverage sitting beside the one
  the product already trusts.
- **No editing of a captured answer.** It is a record of what the candidate said,
  not a draft. It can be deleted; it cannot be revised into something they did not
  say.
- **No capture from anywhere but a finished run's confirmed answers.** Not from
  abandoned runs, not from partially answered ones, not from anything typed into a
  field and not submitted.
- **No inference from evidence to resume content.** Evidence stays evidence. Turning
  an answer into a bullet is what the writer does, per run, grounded — and it stays
  there.
- **No cross-account learning of any kind.** Nothing a candidate types informs
  anything shown to anyone else.
