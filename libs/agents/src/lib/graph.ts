import { END, START, StateGraph } from '@langchain/langgraph';
import type {
  CoverLetter,
  GapReport,
  JobSpec,
  ResumeObject,
  TailoredResume,
} from '@resumegraph/core';
import {
  AnalyzeState,
  type AnalyzeStateType,
  type PipelineDeps,
} from './state.js';
import type { NodeUsage, StepUsage } from './step-usage.js';
import { makeJobAnalyst } from './nodes/job-analyst.js';
import { makeGapAnalyst } from './nodes/gap-analyst.js';
import { makeWriter, type WriterInput } from './nodes/writer.js';
import {
  makeCoverLetterWriter,
  type CoverLetterInput,
} from './cover-letter.js';
import { createAsyncQueue } from './async-queue.js';
import type { WriterAnswer } from './prompts.js';

export interface AnalyzeResult {
  job_spec: JobSpec;
  gap_report: GapReport;
  usage: NodeUsage[];
}

export interface WriteInput {
  resume_text: string;
  job_spec: JobSpec;
  gap_report: GapReport;
  answers: WriterAnswer[];
  /** The structured record the answers were attributed against, when there is one. */
  grounding?: ResumeObject;
}

/** Streamed events from the `write` segment. */
export type WriteEvent =
  | { type: 'delta'; text: string }
  | { type: 'result'; tailored: TailoredResume; usage: NodeUsage };

/** Streamed events from the `coverLetter` segment. */
export type CoverLetterEvent =
  | { type: 'delta'; text: string }
  | { type: 'result'; letter: CoverLetter; usage: StepUsage };

/**
 * The tailoring pipeline: a fixed LangGraph.js graph, `job_analyst → gap_analyst
 * → writer`, split into two callable segments at the interview seam (no
 * `interrupt()`/checkpointer). A completed run makes exactly three LLM calls.
 */
export function createPipeline(deps: PipelineDeps) {
  const analyzeGraph = new StateGraph(AnalyzeState)
    .addNode('job_analyst', makeJobAnalyst(deps))
    .addNode('gap_analyst', makeGapAnalyst(deps))
    .addEdge(START, 'job_analyst')
    .addEdge('job_analyst', 'gap_analyst')
    .addEdge('gap_analyst', END)
    .compile();

  const writer = makeWriter(deps);
  const coverLetterWriter = makeCoverLetterWriter(deps);
  const jobAnalyst = makeJobAnalyst(deps);

  /**
   * The posting alone, read into a job spec — the `job_analyst` node without
   * the gap analysis, for a letter written from a posting. One LLM call.
   */
  async function readPosting(
    jobText: string,
  ): Promise<{ job_spec: JobSpec; usage: NodeUsage[] }> {
    const out = await jobAnalyst({ job_text: jobText } as AnalyzeStateType);
    if (!out.job_spec) throw new Error('readPosting produced no job_spec');
    return { job_spec: out.job_spec, usage: out.usage ?? [] };
  }

  /** Segment 1: `job_analyst` then `gap_analyst`. No writing, no streaming. */
  async function analyze(
    resumeText: string,
    jobText: string,
  ): Promise<AnalyzeResult> {
    const out = await analyzeGraph.invoke({
      resume_text: resumeText,
      job_text: jobText,
    });
    if (!out.job_spec || !out.gap_report) {
      throw new Error('analyze did not produce a job_spec and gap_report');
    }
    return {
      job_spec: out.job_spec,
      gap_report: out.gap_report,
      usage: out.usage,
    };
  }

  /** Segment 2: the `writer` node, streamed. Yields deltas, then the result. */
  async function* write(input: WriteInput): AsyncGenerator<WriteEvent, void> {
    const queue = createAsyncQueue<string>();
    const writerInput: WriterInput = { ...input };
    const done = writer(writerInput, (text) => queue.push(text)).finally(() =>
      queue.close(),
    );

    for await (const text of queue) {
      yield { type: 'delta', text };
    }
    const { result, usage } = await done;
    yield { type: 'result', tailored: result, usage };
  }

  /**
   * Segment (independent of the graph): generate a cover letter grounded in the
   * run's resume + confirmed answers. Streamed like `write`; one LLM call.
   */
  async function* coverLetter(
    input: CoverLetterInput,
  ): AsyncGenerator<CoverLetterEvent, void> {
    const queue = createAsyncQueue<string>();
    const done = coverLetterWriter(input, (text) => queue.push(text)).finally(
      () => queue.close(),
    );
    for await (const text of queue) {
      yield { type: 'delta', text };
    }
    const { letter, usage } = await done;
    yield { type: 'result', letter, usage };
  }

  /** Full non-interactive run (used by the parity smoke test). */
  async function run(
    resumeText: string,
    jobText: string,
    answers: WriterAnswer[],
  ): Promise<{ analysis: AnalyzeResult; tailored: TailoredResume }> {
    const analysis = await analyze(resumeText, jobText);
    let tailored: TailoredResume | undefined;
    for await (const ev of write({
      resume_text: resumeText,
      job_spec: analysis.job_spec,
      gap_report: analysis.gap_report,
      answers,
    })) {
      if (ev.type === 'result') tailored = ev.tailored;
    }
    if (!tailored) throw new Error('write did not produce a result');
    return { analysis, tailored };
  }

  return { analyze, write, run, coverLetter, readPosting };
}

export type Pipeline = ReturnType<typeof createPipeline>;
