# shared-prompt-cache

## Why

`count_tokens` on the live prompts shows that the part of each request identical for every
user — the system prompt plus the structured-output schema — is most of the request:

| node           | model     | system | schema | shared prefix | whole request (live) |
| -------------- | --------- | -----: | -----: | ------------: | -------------------: |
| `writer`       | Sonnet 5  |  2,359 |  2,638 |         5,004 |                5,749 |
| cover letter   | Sonnet 5  |  1,295 |    586 |         1,888 |                2,484 |
| `gap_analyst`  | Sonnet 5  |    873 |    801 |         1,681 |                2,254 |
| profile merger | Sonnet 5  |    306 |    783 |         1,096 |                    — |
| structurer     | Haiku 4.5 |    199 |  2,903 |         3,110 |                3,244 |
| `job_analyst`  | Haiku 4.5 |    326 |  1,000 |         1,334 |                1,384 |

The adapter only marks the end of the request and the résumé, so that shared prefix is cached
_together with one candidate's résumé_ and one user's call never helps another's. Every call
writes the whole prefix to the cache at 1.25× and, with repairs now rare, almost never reads it.

`runs-api` forbids a system-block breakpoint because the system prefix "would be below the
model's minimum cacheable length". That was measured without the schema and against Opus 4.8's
old 4,096 minimum. Sonnet 5 caches from 1,024 tokens, and every Sonnet prefix above clears it.

Input is now the larger cost on these calls: the live `writer` call spent ~$0.014 writing 5,749
prompt tokens against ~$0.008 for its 810 output tokens.

## What Changes

- The adapter marks the **system block** with a cache breakpoint as well, so the system prompt
  and schema are one cache entry shared by every user of that node and model.
- The last-block and caller-declared breakpoints stay (three of the four allowed).
- Two prompt sentences that described the output shape ("Output a STRUCTURED … — not a text
  blob") are removed: native structured outputs (#92) enforce the shape, so they are paid-for
  text that does nothing.

## Non-goals

- Trimming schema field descriptions. They carry constraints JSON schema cannot (#11), and
  removing them brings back repairs; once cached, their cost is 0.1×.
- Caching the Haiku 4.5 nodes. Their shared prefixes (1,334 and 3,110) are under Haiku 4.5's
  4,096 minimum, and padding them to qualify costs more than it saves at current prices.
- A 1-hour TTL. The shared prefix holds no personal data so it is allowed, but it writes at
  2× instead of 1.25× and only pays with at least ~3 calls per node per hour. Revisit with
  traffic numbers; it is one constant.

## Impact

- **Owner:** amends the Anthropic `LlmPort` adapter (`apps/api`), `runs-api`'s requirement.
- **Cost:** with the cache warm (a call on the same node within 5 minutes), the shared prefix is
  read at 0.1× instead of written at 1.25×: about $0.011 less per `writer` call and $0.004 per
  `gap_analyst` and cover-letter call — roughly 40% of a run's cost. With the cache cold nothing
  changes: the prefix was already written at 1.25× through the last-block breakpoint.
- **PII:** none. The new cache entry contains only the system prompt and the schema, which hold
  no personal data. Entries that include résumé text keep the 5-minute TTL.
