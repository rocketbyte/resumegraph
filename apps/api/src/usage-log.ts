import {
  usageOfFailure,
  type NodeUsage,
  type StepUsage,
} from '@resumegraph/agents';

type Subject = { run_id: string } | { owner: string };

/**
 * Emit one step's usage, so a deployment has a per-run cost signal. The
 * pipeline has always reported this and a route once discarded it, which is how
 * a ~7x cost overrun went unnoticed (`llm-cost-optimization`).
 *
 * The tokens are the sum of every attempt, rejected ones included. Scalars
 * only — never resume text, answers or model output (PII). The subject is a
 * run, or the account when the work belongs to no run; the uid is the only
 * identifier that leaves the runtime (`sentry-observability`).
 */
export function logUsage(
  subject: Subject,
  node: NodeUsage['node'],
  usage: StepUsage & Pick<NodeUsage, 'failed'>,
): void {
  console.info('[usage]', {
    ...subject,
    node,
    outcome: usage.failed ? 'failed' : 'ok',
    // More than one only when attempts ran on different models.
    model: [...new Set(usage.models)].join(','),
    attempts: usage.attempts,
    duration_ms: usage.durationMs,
    input_tokens: usage.inputTokens,
    output_tokens: usage.outputTokens,
    cache_read_tokens: usage.cacheReadTokens ?? 0,
    cache_write_tokens: usage.cacheWriteTokens ?? 0,
  });
}

/**
 * The same for work that failed: the provider billed the steps that finished
 * and the one that did not. Logs nothing when `error` did not come from a step.
 */
export function logFailedUsage(subject: Subject, error: unknown): void {
  for (const usage of usageOfFailure(error)) {
    logUsage(subject, usage.node, usage);
  }
}
