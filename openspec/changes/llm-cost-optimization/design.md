## Context

`agent-pipeline` (#5) priced a run at ~$0.25 and the ROADMAP's cost-discipline note asserted
that "prompt caching does not apply (shared prefix below Opus's 4,096-token minimum)". Both
statements were made before a run existed to measure. Measured against the prototype's
reference sample (`../cvAnalizer/data/`: 6.1 KB resume, 2.3 KB posting), the happy path is:

| node          | model    | input tok | output tok (est.) |       cost |
| ------------- | -------- | --------: | ----------------: | ---------: |
| `job_analyst` | Sonnet 5 |     1,602 |               900 |     $0.018 |
| `gap_analyst` | Sonnet 5 |     3,560 |             1,400 |     $0.032 |
| `writer`      | Opus 4.8 |     5,152 |             2,600 |     $0.091 |
|               |          |           |                   | **$0.141** |

The Python prototype on the same inputs is **$0.1357** (measured with its own 261-token GUIDE),
using Opus for all three nodes. It is _cheaper per run than this repo at equal tiers_ — it
emits a markdown blob (`resume_markdown: str`, ~120-token tool schema) rather than our nested
`ResumeObject` (587-token tool schema, ~1.7× the output tokens for the same resume). See the
proposal's Cost/PII section for the tier-normalised table; the short version is that this
pipeline is structurally ~28% heavier and that is a deliberate trade, not a defect to fix.

The observed **$1.00** is ≈7× this repo's own happy path. That is the repair loop, and the repair loop is being triggered by constraints the model
cannot see.

Two diagnostics drove this change. Dumping the tool schema actually sent for `GapReport`
yields no `description` on any field and no encoding whatsoever of the `.refine()` rule:

```json
{
  "matches": {
    "items": {
      "properties": {
        "requirement_id": { "type": "string", "minLength": 1 },
        "evidence": { "type": "string", "enum": ["strong", "partial", "none"] },
        "resume_proof": { "default": "", "type": "string" },
        "question": { "default": "", "type": "string" }
      },
      "required": ["requirement_id", "evidence"]
    }
  }
}
```

The model is asked to satisfy "question non-empty iff evidence is not `strong`" while being
told only that `question` is an optional string. The prototype expressed exactly this rule as
a pydantic `Field(description=...)` and it reached the model. Ours does not.

The second: `TailoredResume`'s `resume_object.contact.required` is `["email"]`. A resume whose
email did not survive PDF extraction has no honest completion — the writer must fabricate
(forbidden by the product's defining constraint) or fail. It fails three times on Opus, then
aborts the run.

## Goals / Non-Goals

**Goals:**

- Make the model see every constraint it is held to, so repairs become rare rather than routine.
- Remove duplicated context from the writer's prompt — the expensive call.
- Make the repairs that do happen cheap (cached prefix) and likely to succeed (echo the failure).
- Land the typical completed run below the Python prototype's **$0.1357** in absolute terms.
  Achieved at $0.0915 — but via the tier choice, not by making the pipeline leaner than its
  reference. At equal tiers this repo remains ~28% heavier, deliberately.
- Give the operator cost visibility: per-node usage recorded, cache hits observable.

**Non-Goals:**

- Reverting the structured `ResumeObject` to a markdown blob.
- Reverting the structured `ResumeObject` to a markdown blob. The structured object is what
  makes template switching cost zero tokens (`template-gallery-export`, #15) — paying ~1.7×
  writer output once, instead of an LLM call per template, is the correct trade.
- Retention/deletion semantics for cached prefixes beyond stating the TTL choice; that is
  `pii-retention-deletion` (#14).

## Decisions

- **Constraints the schema cannot carry become `.describe()` text.** The rule of thumb: if
  `z.toJSONSchema` drops it (`.refine()`) or the provider does not enforce it (`pattern`), the
  model must be told in prose. `.refine()` is retained as the server-side invariant — it is a
  correctness check, not a communication channel. Rationale: this is a straight restoration of
  behavior the prototype had and the port lost, and it is the single highest-leverage fix
  because it attacks retry _frequency_ rather than per-retry cost.

- **`contact.email` becomes optional.** Rationale: a required field with no honest source is a
  fabrication trap. `MODIFIED` against `domain-model`'s resume-object requirement. Downstream
  templates (#13) must render a missing email, which is a rendering concern, not a reason to
  make the writer lie.

- **The writer receives a projected gap report, not the full one.** Keep `requirement_id` and
  `evidence`; drop `resume_proof` (verbatim resume text the writer already holds in full) and
  `question` (restated in the answers block by `runs-api`). Rationale: pure duplication removal
  with no information loss — the writer can still tell which requirements are weak and why it
  is being given each answer. The `analyze` segment's returned `GapReport` is unchanged; the
  projection happens at prompt-assembly time only.

- **Cache breakpoint on the last user content block, not the system block.** Render order is
  tools → system → messages, so a system breakpoint caches tools + system — ~1.4k tokens for
  the writer, below Opus 4.8's 4,096-token minimum, which would silently cache nothing. Placing
  it after the user turn covers ~4.1k and clears the minimum; `gap_analyst` at ~3.4k clears
  Sonnet 5's 2,048. `job_analyst` at ~1.6k stays below Sonnet's minimum and simply will not
  cache — the marker is harmless there (no write is charged for an uncached prefix), so it is
  set unconditionally rather than special-cased per node.

  The consequence to be honest about: because each node has a different tool schema at position
  0, **no prefix is shared across nodes**. Caching therefore buys repair attempts and re-runs of
  the same input within the TTL — not cross-node reuse. It is a variance reducer, not the
  headline saving.

- **The resume is rendered before the posting, with its own breakpoint.** Caching is a prefix
  match, so what leads the prompt determines what is reusable. The prototype put
  `REQUIREMENTS` before `RESUME`, which makes the resume — the one large block a candidate
  reuses across many postings — permanently uncacheable. Leading with the resume makes
  `tools + system + resume` byte-identical across every run for that candidate. `LlmMessage`
  gains an optional `cacheBreakpoint` so the prompt author declares the stable boundary and
  the adapter decides how to express it; the port stays provider-agnostic.

  Measured effect on the reference sample: a second posting against the same resume drops from
  $0.1410 to $0.1277. Section labels are preserved, so this is an ordering change, not a
  semantic one.

- **Default 5-minute TTL, not 1h.** The 1h TTL doubles the write premium and needs three reads
  to break even; our reuse pattern (repairs within one node, seconds apart) fits the 5-minute
  window. It also keeps PII in the provider-side cache for the shortest supported period.

- **Repair re-prompts with the failed output.** `ValidationError` gains a readonly `output`
  carrying the rejected value; `callWithRepair` appends it as an assistant turn followed by the
  issue list. Rationale: the current repair tells the model "your previous response failed
  validation: contact.email: Invalid input" while showing it no previous response — it
  regenerates blind and frequently reproduces the same fault, burning the full cap.

- **Usage is logged where it is already produced.** `runs.ts` destructures
  `{ job_spec, gap_report }` off `analyze()` and drops `usage` on the floor. Log it (and the
  writer's) behind the existing dev-detail predicate. Rationale: there is currently no way to
  confirm any of this from the outside, which is how a 7× overrun went unnoticed.

## The ceiling this change cannot cross

Per-node cost split on the reference sample, after the change:

|                        | input             | output            |
| ---------------------- | ----------------- | ----------------- |
| `job_analyst` (Sonnet) | $0.0055           | $0.0135           |
| `gap_analyst` (Sonnet) | $0.0106           | $0.0210           |
| `writer` (Opus)        | $0.0243           | $0.0650           |
| **total**              | **$0.0404 (29%)** | **$0.0995 (71%)** |

**Every technique in this change — compaction, projection, caching, compact JSON — competes
for 29% of the bill.** The writer's output alone is 46% of a run. That is inherent to emitting
a structured `ResumeObject` rather than a markdown blob (~1.7× the tokens for the same resume),
and that cost is deliberately paid once so template switching later costs zero tokens.

**This is why the routing change happened.** Prompt-level optimization had very little left to
win; the tier per node was the whole remaining lever. Surfaced as an explicit decision (it
trades quality on the node that is the product) and taken: `writer` → Sonnet 5, `job_analyst`
→ its own Haiku 4.5 extractor tier, `gap_analyst` unchanged on Sonnet 5. Result $0.0915/run.

If quality regresses on the rewrite, `CVGS_WRITER_MODEL=claude-opus-4-8` restores the previous
behavior without a deploy — that seam is the reason the tiers are env-resolved rather than
compiled in.

## Risks / Trade-offs

- **Descriptions add input tokens.** ~120 tokens across the three tool schemas, ~$0.0008/run.
  It pays for itself if it prevents one repair in 100 runs; it is expected to prevent most.
- **Optional email weakens the resume object's guarantees.** Accepted: a rendered resume
  missing a contact line is a visible, correctable defect; an invented email is a silent,
  product-destroying one.
- **Reordering the prompt could shift model behavior.** The prototype's section order is
  changed (resume first). Sections stay explicitly labelled and no content is dropped, so this
  should be inert — but it is a behavioral surface, and the parity smoke test is what guards it.
- **Projecting the gap report could starve the writer of nuance.** Mitigated by keeping
  `evidence` per requirement and by the answers block carrying each question verbatim. The
  parity smoke test guards the grounding invariants either way.
- **Provider-side caching of resume text.** Stated in the proposal's Cost/PII section: no new
  data leaves the system, but the prefix persists for the ephemeral TTL. Mitigated by taking
  the shortest TTL and by leaving hard-delete to #12.

## Migration Plan

No data migration. `contact.email` moving from required to optional is backward compatible for
stored runs — previously written `resume_object`s still parse. `ValidationError`'s new `output`
is an added readonly field with a default, so existing constructor call sites are unaffected.
No API contract change is visible to the web client.

## Open Questions

- Should `job_analyst` move to a cheaper tier (Haiku 4.5 would take it from $0.018 to ~$0.006)?
  Deferred: it is a routing-config decision, and the extraction quality there feeds every
  downstream node.
- Should the repair cap drop from 2 to 1 on the writer specifically? Deferred until the
  post-change repair rate is observable from the new usage logs.
