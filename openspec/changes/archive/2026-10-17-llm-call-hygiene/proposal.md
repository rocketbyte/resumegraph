# llm-call-hygiene

## Why

`llm-cost-optimization` (#11) found that a run cost ~7× its estimate because of repairs, and
made repairs rarer and cheaper. Four gaps remain in the one adapter every model call goes
through (`apps/api/src/adapters/anthropic-llm.ts`):

- **Schema-valid output is requested, not guaranteed.** Structured output is a forced tool call,
  so a malformed shape is caught after the fact and repaired with a full-price call.
- **The repair loop echoes `null`.** LangChain validates with Zod before handing the value back
  and replaces a rejected value with `null`, so `ValidationError.output` is `null` and the model
  is asked to fix a response it cannot see — the exact failure #11 set out to remove.
- **Reasoning is left to model defaults.** No call sets `thinking`, so whether a node pays for
  reasoning tokens depends on each model's default (Sonnet 5 defaults to adaptive thinking;
  Opus 4.8 and Haiku 4.5 do not). A tier swap through env could add a hidden output-token line
  item, and output is ~71% of a run.
- **A truncated or refused response is repaired.** A response cut off at `max_tokens`, or a
  refusal, fails validation and is retried at the same cap — paying again for the same outcome.

## What Changes

- The adapter requests **native structured outputs** (`output_config.format`, LangChain's
  `method: "jsonSchema"`), so the response is constrained to the schema. Constraints JSON schema
  cannot carry are moved into field descriptions by the SDK and still validated by Zod.
- The adapter **parses the raw response itself** and validates with Zod, so a rejected value
  reaches the repair loop intact.
- Reasoning is **set explicitly** on every call (`thinking: disabled`), matching what the
  forced-tool path ran with. Turning it on per node is a separate, eval-gated decision.
- A response that stopped at `max_tokens` or was refused raises a typed
  `LlmIncompleteOutputError` and is **not repaired**.

## Non-goals

- Changing any node's model tier or effort. Those trade quality for cost and need an eval first.
- A longer cache TTL. The prefix holds resume text; the 5-minute TTL decision in #11 stands.
- Batch processing. Every call has someone waiting on it.
- Streaming structured output.

## Impact

- **Owner:** amends the Anthropic `LlmPort` adapter in `apps/api`; its ownership is unchanged.
  `libs/core` gains one error class; the port interface is unchanged.
- **Cost:** fewer schema repairs (each one a full-price call); no repair spent on a truncated or
  refused response; no reasoning tokens unless a node asks for them.
- **PII:** none. Nothing new is sent, stored, or retained; the cache TTL is unchanged.
