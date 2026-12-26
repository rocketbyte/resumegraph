import type { LlmUsage } from '@resumegraph/core';

/**
 * What one step spent: every attempt summed, including the rejected ones, each
 * of which is a full-price call (`ai-cost-and-speed`, #180).
 */
export interface StepUsage extends Omit<LlmUsage, 'firstTokenMs'> {
  attempts: number;
  /** The model each attempt ran on, in order. */
  models: string[];
  durationMs: number;
}

/** A step's spend, named. `failed` marks the step that ended in an error. */
export interface NodeUsage extends StepUsage {
  node: NodeName;
  failed?: true;
}

/** The steps that call a model, named as they are in the graph. */
export type NodeName =
  | 'job_analyst'
  | 'gap_analyst'
  | 'writer'
  | 'cover_letter_writer'
  | 'profile_structurer'
  | 'profile_merger'
  | 'resume_translator';

export function noUsage(): StepUsage {
  return {
    inputTokens: 0,
    outputTokens: 0,
    cacheReadTokens: 0,
    cacheWriteTokens: 0,
    attempts: 0,
    models: [],
    durationMs: 0,
  };
}

/** Add one attempt's tokens. A call that failed before an answer has none. */
export function addAttempt(
  total: StepUsage,
  model: string,
  usage: LlmUsage | undefined,
): void {
  total.attempts += 1;
  total.models.push(model);
  total.inputTokens += usage?.inputTokens ?? 0;
  total.outputTokens += usage?.outputTokens ?? 0;
  total.cacheReadTokens =
    (total.cacheReadTokens ?? 0) + (usage?.cacheReadTokens ?? 0);
  total.cacheWriteTokens =
    (total.cacheWriteTokens ?? 0) + (usage?.cacheWriteTokens ?? 0);
}

/*
 * What was spent before a failure, kept beside the error rather than on it: a
 * step can fail with any error, including a provider's own, and the error must
 * reach the caller unchanged.
 */
const spentByStep = new WeakMap<object, StepUsage>();
const spentByNodes = new WeakMap<object, NodeUsage[]>();

const isObject = (value: unknown): value is object =>
  typeof value === 'object' && value !== null;

/** Record what a step's calls cost before `error` ended it. Returns the error. */
export function withStepUsage<E>(error: E, usage: StepUsage): E {
  if (isObject(error)) spentByStep.set(error, usage);
  return error;
}

export function stepUsageOf(error: unknown): StepUsage | undefined {
  return isObject(error) ? spentByStep.get(error) : undefined;
}

/** Name the failed step, after the steps that finished before it. */
export function withNodeUsage(error: unknown, usage: NodeUsage[]): void {
  if (isObject(error)) spentByNodes.set(error, usage);
}

/**
 * Every step a failed pipeline call paid for: the ones that finished, then the
 * one that failed. Empty when the error did not come from a step.
 */
export function usageOfFailure(error: unknown): NodeUsage[] {
  return (isObject(error) && spentByNodes.get(error)) || [];
}
