## Context

Every model call goes through `createAnthropicLlm` (`apps/api`), built on `@langchain/anthropic`
1.5.1, which already supports `thinking`, `outputConfig` and `withStructuredOutput(..., { method:
"jsonSchema" })` (native structured outputs via `output_config.format`). The pipeline's schemas
(`JobSpec`, `GapReport`, `TailoredResume`, `CoverLetter`, `MergePlan`, `ResumeObject`) all
convert: none is recursive, and the one record (`ResumeObject.section_headings`) becomes a closed
empty object, which is what a structurer should produce for it anyway (it defaults to `{}`).

## Decisions

- **`method: "jsonSchema"`.** Constrained decoding makes a malformed shape impossible rather than
  repairable. The SDK's transform strips what structured outputs cannot enforce (`minLength`,
  numeric bounds) and appends it to the field description; Zod `.refine()` rules were already
  described in prose (#11). Zod remains the validator — the constraint narrows what can go wrong,
  it does not replace the check.
- **Parse the raw text in the adapter.** `withStructuredOutput(..., { includeRaw: true })`
  replaces a value that fails Zod with `parsed: null`. The adapter reads the raw message's text,
  `JSON.parse`s it and runs `safeParse`, so `ValidationError.output` is what the model produced.
- **`thinking: { type: "disabled" }`, explicitly.** LangChain omits `thinking` unless set, so a
  model's default decided it. Forced tool calls cannot be combined with thinking, so the previous
  path ran without it; native structured outputs can think, so leaving it unset would silently
  start billing reasoning on Sonnet 5. Disabled is accepted by Haiku 4.5, Sonnet 5, Opus 4.8 and
  Opus 5 (at the default effort). Models that reject it (Opus 5.5, Fable 5.x) fail loudly on the
  first call, which is the right outcome for an unreviewed tier swap.
- **Stop reason gates repair.** `max_tokens` and `refusal` raise `LlmIncompleteOutputError` (a
  `DomainError`, like `LlmValidationExhaustedError`). It is not a `ValidationError`, so
  `callWithRepair` propagates it without spending an attempt.

## Risks

- A schema the API cannot compile fails with a 400 on its first call. Covered by the gated
  behavioral-parity smoke test, which exercises every pipeline node against the real API.
- If the forced-tool path was in fact reasoning on Sonnet 5, disabling it changes quality. The
  writer's quality signals on each node's span (`cvgs.*`) and the smoke test are the check.
