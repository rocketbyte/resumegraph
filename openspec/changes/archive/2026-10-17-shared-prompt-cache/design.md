## Context

Prompt caching is a prefix match, rendered `tools → system → messages`; the structured-output
schema (`output_config.format`) belongs to the stable part of that prefix. A cache write at a
breakpoint only charges the tokens after the previous cached breakpoint, so adding an earlier
breakpoint never makes a request more expensive — it only lets a shorter prefix be found.

## Decisions

- **Mark the system block in the adapter, unconditionally.** Every node's system prompt is a
  module constant, so it is stable by construction; declaring it per prompt would be ceremony.
  On a model whose minimum the prefix does not reach (Haiku 4.5), the marker caches nothing and
  costs nothing — an uncached prefix pays no write premium.
- **Three breakpoints: system, the declared stable boundary (resume or career record), the
  last block.** Within the four allowed. The last block still serves repairs, which re-send the
  same prefix seconds later; its extra write is now only the few hundred tokens after the resume.
- **5-minute TTL everywhere.** Same as today, so the worst case (no reuse) costs exactly what it
  costs now.

## Risks

- None to output: caching does not change what the model sees. Verified by reading
  `cache_read_input_tokens` on two consecutive calls for different candidates.
