import { noopTracer, type SpanHandle } from '@resumegraph/core';
import type { PipelineDeps } from './state.js';
import {
  stepUsageOf,
  withNodeUsage,
  type NodeName,
  type NodeUsage,
  type StepUsage,
} from './step-usage.js';

/**
 * Run a pipeline node inside a reported unit of work.
 *
 * The SDK-level LangGraph instrumentation available to `apps/api` traces the
 * compiled *graph* — one span covering `job_analyst → gap_analyst` together —
 * and cannot see `writer` or `cover_letter_writer` at all, since neither is a
 * graph node: both are called directly so their output can be streamed. Per-node
 * timing therefore has to be reported by the nodes, which are the only code that
 * knows where one starts and ends.
 *
 * It reports through the injected `Tracer` and defaults to `noopTracer`, so
 * `libs/agents` stays framework-free and every existing caller and test runs
 * unchanged with nothing supplied.
 *
 * Attributes follow the OpenTelemetry GenAI conventions where one applies, so a
 * node span sits alongside the model-call spans the API's LangChain
 * instrumentation emits underneath it rather than in a private vocabulary.
 * NONE of them carry the resume, the posting, or an answer — only the node's
 * identity, its model, and counts.
 *
 * A step that fails reports what it spent on its span and beside its error
 * (`usageOfFailure`), together with `before`: the steps of the same pipeline
 * call that had already finished and would otherwise be lost with it.
 */
export function nodeSpan<T>(
  deps: PipelineDeps,
  node: NodeName,
  model: string,
  work: (span: SpanHandle) => Promise<T>,
  before: readonly NodeUsage[] = [],
): Promise<T> {
  const tracer = deps.tracer ?? noopTracer;
  return tracer.span(
    node,
    {
      'gen_ai.operation.name': 'invoke_agent',
      'gen_ai.agent.name': node,
      'gen_ai.request.model': model,
      'cvgs.node': node,
    },
    async (span) => {
      try {
        return await work(span);
      } catch (error) {
        const usage = stepUsageOf(error);
        if (usage) {
          span.setAttributes(usageAttributes(usage));
          withNodeUsage(error, [...before, { node, ...usage, failed: true }]);
        }
        throw error;
      }
    },
  );
}

/**
 * Token counts as span attributes, split by billing disposition exactly as
 * `LlmUsage` defines them — a cache hit must not read as an ordinary large
 * prompt. Recorded on the node span (not only on the underlying model call) so
 * that cost aggregates per node, which is the unit the routing config is
 * expressed in.
 */
export function usageAttributes(
  usage: StepUsage,
): Record<string, number | string> {
  return {
    // The fallback's when it had the last word; the request names the step's own.
    'gen_ai.response.model': usage.models.at(-1) ?? '',
    'gen_ai.usage.input_tokens': usage.inputTokens,
    'gen_ai.usage.output_tokens': usage.outputTokens,
    'gen_ai.usage.cache_read_tokens': usage.cacheReadTokens ?? 0,
    'gen_ai.usage.cache_write_tokens': usage.cacheWriteTokens ?? 0,
    'cvgs.llm.attempts': usage.attempts,
  };
}
