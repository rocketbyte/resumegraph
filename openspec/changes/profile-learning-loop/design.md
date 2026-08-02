## Context

The product's central claim is that it acquires truth by asking rather than by
guessing. The interview is that mechanism, and its output — an answer in the
candidate's own words, tied to a requirement they were asked about — is the highest-
quality data the system ever holds.

It is currently written to `RunRecord.answers`, read once by the writer in the same
request, and never read again.

Everything below follows from two facts about that data: it is uniquely valuable,
and it is uniquely sensitive. A design that optimizes only for the first produces a
product that silently accumulates a dossier. A design that optimizes only for the
second throws away the thing that makes the product work.

## Goals / Non-Goals

**Goals:**

- Confirmed answers survive the run that collected them.
- The candidate knows it is happening, can see what was kept, and can remove any of
  it or stop it entirely.
- The interview's shortening is legible rather than mysterious.
- No model-written text enters the record.

**Non-Goals:**

- Promoting answers into résumé bullets; suppressing questions by our own rule;
  capturing anything not personally typed and submitted; any cross-account learning.

## Decisions

### 1. Capture is automatic, and every consequence of that is made visible

The alternative is an opt-in prompt at the end of each run: "keep these answers?"

Rejected, because it is a worse trade in both directions. A prompt at the end of a
long flow is answered by dismissal — so the feature would rarely engage, and the
interview would keep re-asking, which is the entire problem. And a prompt is not
meaningful consent when it appears at the moment the candidate wants to be finished.

So capture is automatic, and the burden moves to being **legible and reversible**:
stated at the moment it happens, itemized on the record's screen, individually
deletable, and switchable off in advance. That is a stronger position than a
click-through, because it is still true in six months when the candidate wonders
what the product knows.

### 2. Only what the candidate typed, and only from a finished run

Two boundaries, both narrow on purpose.

**Only their words.** The writer's bullets are model prose grounded in a source; they
belong on the run. If a candidate wants a finished résumé in their record, #41 will
merge it with review, provenance and an allowance. Letting it in as a side effect of
finishing a run would mean the record — the thing whose provenance panel exists to
prove nothing was invented — quietly filling with generated text.

**Only a finished run.** An abandoned run's partial answers were never submitted to
anything. Capturing them would mean the product keeps what you typed and walked away
from, which is the behavior people fear from software like this.

### 3. Questions are not suppressed by a rule of ours

The obvious implementation of "stop re-asking" is a list of previously answered
requirements, matched against the new run's questions.

Rejected. It would be a **second judgement of coverage**, sitting beside the one the
product already makes and trusts: `gap_analyst` scoring a source. Two judgements
disagree eventually, and when they do, the wrong one wins silently — a requirement
suppressed by string matching that the analyst would have asked about, and no way for
anyone to see why the question is missing.

The correct mechanism is already built. #42 puts the evidence in the grounding text,
`gap_analyst` scores it as it scores everything else, and a requirement the candidate
has already evidenced comes back `strong` or `partial` and generates no question. The
interview shortens because the source got better, which is the only reason a question
should ever disappear.

### 4. The interview states what it did not need to ask

`gap_report` already holds every requirement with its evidence score. A requirement
scored `strong` produced no question, and today nothing tells the candidate that.

Before this change that was invisible-but-fine — the score reflected the résumé they
had just uploaded, so a short interview meant a good résumé. Now a short interview
means the record did the work, and that is the product's value proposition
demonstrating itself. Leaving it silent wastes the one moment the accumulation is
obviously worth something.

So the interview panel states how many requirements the record already covered, and
which. This is a projection of data the run already holds; no model call, no new
field.

### 5. Evidence is deletable but not editable

An entry can be removed. It cannot be reworded.

An editable answer stops being a record of what the candidate said and becomes a
draft of what they would like the system to believe. That is a small distinction with
a large consequence: the evidence log's whole value to the writer is that it is
first-hand testimony, and its whole value to the candidate is that they can see
exactly what the product is working from.

Wanting to change what an entry says is a legitimate need with a correct answer:
delete it, and say the better thing next time — or put it in the record itself, which
is the editable document.

### 6. Deletion goes through the existing versioned write

Evidence is part of the record, and `PUT /career-profile` already replaces the record
wholesale with a version check. Removing an entry is reading the record, dropping the
entry, and writing it back.

No `DELETE /career-profile/evidence/:id`. A second write path to the same document
would need its own concurrency story, and this one already has the right one.

### 7. Capture failure never fails the run

Capture happens after the writer's result is stored and streamed. If it fails, the
run has still succeeded, the candidate still has their résumé, and the failure is
logged — never surfaced as a broken run.

The reverse — a completed, paid-for tailoring reported as failed because a record
update lost a version race — would trade the expensive thing for the cheap one. A
lost capture costs one re-asked question next time.

## Risks / Trade-offs

- **Automatic capture will surprise someone** → It is stated at capture, itemized
  afterwards, individually deletable, and switchable off. That is more than most
  products offer for data the user typed into a form on purpose, and it is the
  minimum for data this sensitive.
- **The evidence log grows without bound** → It grows by a handful of entries per
  run, each a paragraph. If it becomes large enough to matter for grounding cost,
  #42's measurement task is where that shows up, and the answer is the bounded
  projection already contemplated there.
- **An answer given for one job is used for another** → That is the feature, and it
  is what "your experience" means. It is also why the answers are stored as evidence
  rather than as résumé content: the writer decides per job whether an answer is
  relevant, grounded, the same way it always has.
- **A candidate switches careers and old evidence misleads** → Every entry is dated,
  attributed and deletable, and the record screen shows them. Not solved
  automatically, and not hidden.
- **Turning capture off leaves the record static** → The switch says so plainly, in
  the same sentence that offers it.

## Migration Plan

None. The evidence log exists from #39, is optional, and is empty for every existing
record. Runs already store their answers; nothing about that changes, and nothing is
backfilled — a candidate's history is not silently ingested by a deploy. Their next
run starts filling the log, with the disclosure that comes with it.

The preference defaults to on for new and existing accounts, which is the decision
the disclosure and the delete affordances are there to earn. Rollback is the previous
bundle; evidence captured before a rollback is valid data that later code reads.

## Open Questions

- Whether a candidate should be able to add evidence **directly** — typing something
  they know is true without waiting for a job to ask about it. It is plainly useful
  and it opens a path for putting arbitrary text where the writer will read it as
  confirmed testimony, which deserves its own thinking about what "confirmed" means
  when nothing asked.
- Whether the interview's coverage statement should name the requirements or only
  count them. Naming is more convincing and more screen; counting is honest and
  quiet. Start with the count plus a disclosure, and look at whether anyone opens it.
