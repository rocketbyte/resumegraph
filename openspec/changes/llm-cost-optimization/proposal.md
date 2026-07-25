## Why

A completed run costs **~7× the priced estimate**. `agent-pipeline` (#5) budgeted ~$0.25/run
for exactly three LLM calls; a real run through the web flow was measured at **~$1.00**. The
overrun is not model choice. It is **repair retries firing on constraints the model was never
shown**.

Two invariants live in Zod but are erased on the way to the provider:

- `MatchSchema.refine()` — "question is non-empty iff evidence is not `strong`" — is dropped
  silently by `z.toJSONSchema`. The generated tool schema contains no trace of it.
- `Requirement.id`'s kebab-case regex becomes a JSON-Schema `pattern`, which the provider does
  not enforce.

Worse, the TypeScript port dropped **every field description** the prototype carried as
pydantic `Field(description=...)`. The emitted tool schema has zero `description` keys, so the
model is guessing at `keywords`, `resume_proof`, `match_score` semantics, and the question
rule. Each guess that trips a Zod check re-runs the **entire** node — `callWithRepair` retries
up to 3× at full input+output price, and on the writer that is Opus 4.8 at $25/MTok output.

Separately, `contact.email` is required. PDF extraction routinely loses the email, which forces
the writer to either fabricate one — violating the product's defining constraint — or fail
validation three times and abort the run after ~$0.27 of Opus.

## What Changes

- **Constraints become descriptions.** Every rule the JSON Schema cannot express or the
  provider does not enforce moves into `.describe()` so it reaches the model in the tool
  definition — restoring the prototype's field guidance. The `.refine()` stays as the
  server-side invariant; it is no longer the model's first notice of the rule.
- **`contact.email` becomes optional.** Fail open rather than force fabrication or a
  guaranteed triple-Opus abort.
- **The writer stops receiving duplicated context.** It is sent a projected gap report
  (`requirement_id` + `evidence`); `resume_proof` duplicates the resume it already has in
  full, and `question` duplicates the answers block assembled by `runs-api`.
- **JSON in prompts is serialized compactly** — `JSON.stringify(x, null, 2)` costs ~520
  wasted tokens per writer call and ~200 per gap-analyst call for indentation.
- **Repair echoes the failed output.** `ValidationError` carries the offending value; the
  repair turn appends it as an assistant message and asks for a targeted correction instead of
  a blind regeneration with no memory of what was wrong.
- **Prompt caching is enabled**, with two breakpoints. The tail breakpoint goes on the last
  user content block, not the system block: tools + system alone (~1.4k tokens) sit below
  Opus's 4,096-token minimum, while the full turn clears it — so repair attempts read the
  prefix at ~0.1×. The second breakpoint follows the **resume**, which is now rendered BEFORE
  the posting-specific content: caching is a prefix match, and one candidate tailoring one
  resume to many postings is this product's dominant usage pattern. The prototype's ordering
  (requirements first) put volatile content in front and made the resume permanently
  uncacheable.
- **Per-run usage is logged.** `runs-api` already receives `NodeUsage` from `analyze` and
  discards it, leaving no cost visibility at all.

- **Model routing gains a third tier and cheaper defaults.** `job_analyst` does mechanical
  extraction from a posting and no longer shares the analyst tier — it gets its own
  `extractorModel` (default Haiku 4.5). The writer default moves from Opus 4.8 to Sonnet 5.
  This was raised as a decision rather than assumed, because it trades quality for cost on the
  node that _is_ the product; the owner chose it explicitly. Every tier stays overridable
  (`CVGS_WRITER_MODEL`, `CVGS_ANALYST_MODEL`, `CVGS_EXTRACTOR_MODEL`), so reverting the writer
  to Opus is an env change, not a deploy.

Non-goal: reverting the structured `ResumeObject` to a markdown blob.

## Capabilities

### New Capabilities

<!-- none — cost discipline is cross-cutting per the ROADMAP, not a standalone capability -->

### Modified Capabilities

- `domain-model`: LLM-facing schemas carry model-directed descriptions; `contact.email` is
  optional; `ValidationError` carries the rejected value.
- `tailoring-pipeline`: prompt assembly compacts writer context, serializes JSON without
  indentation, and orders stable content first; bounded repair re-prompts with the failed
  output; model routing exposes one tier per node instead of two.
- `runs-api`: the Anthropic adapter sets a prompt-cache breakpoint and reports cache token
  counts; the create-run route records per-node usage.

## Impact

- **Modified:** `libs/core/src/lib/{job,gap,resume,tailoring,errors}.ts`,
  `libs/core/src/lib/ports/llm.ts`, `libs/agents/src/lib/{prompts,structured,routing,state}.ts`,
  `libs/agents/src/lib/nodes/job-analyst.ts`, `apps/api/src/adapters/anthropic-llm.ts`,
  `apps/api/src/{composition,routes/runs}.ts`, `.env.example`.
- **Dependencies:** none added.
- **Cost/PII:** adds no new data flow. Measured on the reference sample:

  |                                     | before  | prompt work only | + routing (shipped) |
  | ----------------------------------- | ------- | ---------------- | ------------------- |
  | cold run (new resume)               | $0.1410 | $0.1399          | **$0.0915**         |
  | warm run (2nd posting, same resume) | $0.1410 | $0.1277          | **$0.0824**         |
  | run with one repair                 | $0.2820 | $0.2074          | **$0.1320**         |
  | worst case (cap exhausted)          | $0.4220 | $0.4200          | **$0.2746**         |

  **Be clear about what this buys.** The happy path barely moves — the ~1,065 tokens of field
  descriptions added across the three tool schemas very nearly cancel the savings from compact
  JSON and the projected gap report. That is the intended trade: those tokens are what stop
  the retries. The win is that the **observed $1.00 was ~7× the happy path**, and every
  mechanism that produced that multiplier is removed. Python prototype: $0.143.

  A structural ceiling limits how much prompt work alone can achieve: **71% of a run's cost is
  output tokens** ($0.0995 of $0.140), which no amount of input trimming or caching touches.
  That is why the routing column exists — the tier decision moved the bill roughly 5× further
  than every prompt optimization combined. (Figures use Sonnet 5 list pricing, $3/$15 — the
  introductory $2/$10 running through 2026-08-31 makes them lower still.)

  **Honest comparison against the Python prototype.** Measured with the prototype's own GUIDE
  (261 tokens, not the 709-token version this repo renders), it costs **$0.1357** per run, not
  the $0.143 quoted earlier in this document's first draft. Normalising the model tiers:

  |                         | prototype | this repo             |
  | ----------------------- | --------- | --------------------- |
  | all Opus 4.8            | $0.1357   | $0.1737               |
  | haiku / sonnet / sonnet | $0.0704   | **$0.0915** (shipped) |

  **At equal tiers this repo is ~28% more expensive per run than the prototype, and always will
  be.** Two deliberate costs account for it, and neither should be "optimized away":

  - The structured `ResumeObject` costs ~1,100 more output tokens than the prototype's
    `resume_markdown` blob. That is what makes template switching a data operation instead of
    an LLM call (`template-gallery-export`, #15) — it is paid once per run rather than once per
    template.
  - The field descriptions and richer schemas add ~1,000 input tokens. That is what stops the
    retries. The prototype has no repair loop at all: malformed output raises and the run dies,
    so it never pays for a retry and never recovers from one either.

  So the shipped run is cheaper than the prototype in absolute terms because of the tier
  choice, not because the pipeline is leaner. Anyone reading this later should not conclude the
  port is more token-efficient than its reference — it is not, by design.

  **PII:** prompt caching
  stores the request prefix — which contains resume text (PII) — provider-side for the
  ephemeral 5-minute TTL; this is the same data already sent in the request body and is not a
  new retention surface, but it MUST be stated: no cache breakpoint is set on any request the
  candidate has asked to be deleted mid-flight, and the TTL is left at the 5-minute default
  rather than 1h. Retention and hard-delete remain owned by `pii-retention-deletion` (#14).
