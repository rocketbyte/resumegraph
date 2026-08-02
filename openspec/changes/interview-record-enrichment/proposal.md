# interview-record-enrichment

## Why

The interview is the only moment this product learns something it could not have read
off a document. The candidate is asked what their résumé did not prove, they answer in
their own words, and — since `answer-attribution` (#42) — they say which job it happened
at. That is first-hand, attributed, un-inventable fact.

Today all of it dies with the run. The writer works the answer into one tailored résumé
and the career record never hears about it, so the same candidate is asked the same
question next month. The only route into the record is folding a whole tailored résumé
in by hand, which nobody discovers, and which brings a document shaped by one posting —
headline mirroring that job title, keywords injected verbatim — into a record that is
supposed to describe a career.

Meanwhile tailoring still starts from a file the candidate has to find, even when the
record already holds everything that file contains.

This change closes the loop in both directions: the record becomes what tailoring
**starts from**, and answered experience flows **back into** it automatically.

## What Changes

- **Tailoring starts from the record.** With a career record, `POST /runs` grounds on it
  by default — no file to find, and the grounding text is byte-identical across postings,
  which is the prefix `llm-cost-optimization` (#11) built the cache layout for.

- **Uploading stays a choice.** A candidate can still bring a fresh document, and the
  tailoring is then based on that document, exactly as today.

- **An answered experience reaches the record automatically.** The bullet the writer
  already wrote for an affirmative answer is added to the record at the role the candidate
  named. No second model call: the writer declares which bullet came from which answer,
  and a pure function carries it across. Automatic is defensible **only here** — the
  candidate personally said "I did this, at that job", moments ago.

- **Never duplicated.** A bullet the role already states is dropped by a normalized
  comparison before any model is asked, and re-applying the same run replaces its own
  earlier contribution rather than appending beside it.

- **An uploaded résumé is never folded in silently.** Experience in an upload that the
  record does not hold is **offered** at review, through `profile-ingestion`'s existing
  proposal-and-review. Handing over a file is not the same act as answering a question
  about one job, and it does not carry the same consent.

## Impact

- **Capabilities**: introduces `record-enrichment`. Behaviour it changes in
  `tailoring-ux`, `runs-api` and `tailoring-pipeline` is stated here rather than as
  deltas, because those specs describe a flow this change replaces wholesale.

- **Supersedes `profile-first-tailoring`**, which owned "tailoring opens on the record"
  and "offered to the record at review". Removed rather than left to overlap, per the
  one-owner rule.

- **Ports / adapters**: none added. No new store, no new collection, no new endpoint for
  the automatic path — it is part of finishing a run.

- **LLM spend**: **zero additional calls on the happy path**, and a measurable _saving_.
  The bullet is the writer's own output, harvested rather than regenerated. Dedup is a
  normalized string comparison. `profile_merger` is consulted only for bullets the rules
  cannot settle, batched into one call, and scoped to **one role's** bullets rather than
  the whole record — an order of magnitude less prompt than a document merge. Grounding on
  the record removes the extraction call an upload needs.

- **No new LangGraph node and no tool.** The graph stays `job_analyst → gap_analyst`.
  Record maintenance is a different aggregate reached by a different action; putting it in
  the graph would make the graph span two aggregates and a human approval.

- **PII**: no new category and no new collection. Bullets and role keys already live in
  `RunRecord` and `CareerProfile`, and inherit their owner scope, retention and deletion.
  The record's retention statement is unchanged; what changes is that it fills up faster,
  which the review step says out loud.
