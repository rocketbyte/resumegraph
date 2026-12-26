import { Annotation } from '@langchain/langgraph';
import type { GapReport, JobSpec, LlmPort, Tracer } from '@resumegraph/core';
import type { AiSteps } from './ai-steps.js';
import type { NodeUsage } from './step-usage.js';

/** Everything the graph nodes need, injected by the caller (no globals). */
export interface PipelineDeps {
  llm: LlmPort;
  /** Another configuration than the product's, for tests and the benchmark. */
  steps?: AiSteps;
  /** bounded structured-output repair attempts per node (default 2) */
  repairAttempts?: number;
  /**
   * Reports node boundaries as timed units of work. Optional and defaulting to
   * `noopTracer`, so the pipeline stays framework-free and behaves identically
   * when nothing is supplied — which is the case in every unit test and in any
   * deployment with no tracing destination configured.
   */
  tracer?: Tracer;
}

/**
 * State for the `analyze` segment (`job_analyst` → `gap_analyst`). Usage is
 * accumulated across nodes via a concat reducer.
 */
export const AnalyzeState = Annotation.Root({
  resume_text: Annotation<string>(),
  job_text: Annotation<string>(),
  /** The career record names the roles, so the analysis need not. */
  roles_known: Annotation<boolean | undefined>(),
  job_spec: Annotation<JobSpec | undefined>(),
  gap_report: Annotation<GapReport | undefined>(),
  usage: Annotation<NodeUsage[]>({
    reducer: (a, b) => a.concat(b),
    default: () => [],
  }),
});
export type AnalyzeStateType = typeof AnalyzeState.State;
