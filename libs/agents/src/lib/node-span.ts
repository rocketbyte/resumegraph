import { noopTracer, type LlmUsage, type SpanHandle } from '@resumegraph/core';
import type { PipelineDeps } from './state.js';

/** The nodes that report themselves, named as they are in the graph. */
export type NodeName =
  | 'job_analyst'
  | 'gap_analyst'
  | 'writer'
  | 'cover_letter_writer'
  | 'profile_structurer'
  | 'profile_merger'
  | 'resume_translator';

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
 */
export function nodeSpan<T>(
  deps: PipelineDeps,
  node: NodeName,
  model: string,
  work: (span: SpanHandle) => Promise<T>,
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
    work,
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
  usage: LlmUsage,
  attempts: number,
): Record<string, number> {
  return {
    'gen_ai.usage.input_tokens': usage.inputTokens,
    'gen_ai.usage.output_tokens': usage.outputTokens,
    'gen_ai.usage.cache_read_tokens': usage.cacheReadTokens ?? 0,
    'gen_ai.usage.cache_write_tokens': usage.cacheWriteTokens ?? 0,
    'cvgs.llm.attempts': attempts,
  };
}
