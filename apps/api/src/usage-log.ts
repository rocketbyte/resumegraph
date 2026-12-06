/** The token counts a model call reports. */
export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
}

/**
 * Emit one node's token usage, so a deployment has a per-run cost signal. The
 * pipeline has always reported this and a route once discarded it, which is how
 * a ~7x cost overrun went unnoticed (`llm-cost-optimization`).
 *
 * Counts only — never resume text, answers or model output (PII). The subject
 * is a run, or the account when the work belongs to no run; the uid is the only
 * identifier that leaves the runtime (`sentry-observability`).
 */
export function logUsage(
  subject: { run_id: string } | { owner: string },
  node: string,
  usage: TokenUsage,
): void {
  console.info('[usage]', {
    ...subject,
    node,
    input_tokens: usage.inputTokens,
    output_tokens: usage.outputTokens,
    cache_read_tokens: usage.cacheReadTokens ?? 0,
    cache_write_tokens: usage.cacheWriteTokens ?? 0,
  });
}
