import {
  createPipeline,
  makeGapAnalyst,
  makeProfileMerger,
  makeProfileStructurer,
  makeResumeTranslator,
  type ModelRouting,
  type NodeName,
  type PipelineDeps,
} from '@resumegraph/agents';
import {
  hasTemplateCatalog,
  rolesAsGrounding,
  textsToTranslate,
  translatableText,
  type CoverLetter,
  type GapReport,
  type JobSpec,
  type LlmPort,
  type MergePlan,
  type ResumeObject,
  type TailoredResume,
} from '@resumegraph/core';
import { PRODUCT_ROUTING } from '../../model-routing.js';
import type { BenchmarkCase } from './cases/index.js';

/** What each step returns, by name. */
export interface StepOutputs {
  job_analyst: JobSpec;
  gap_analyst: GapReport;
  writer: TailoredResume;
  cover_letter_writer: CoverLetter;
  profile_structurer: ResumeObject;
  profile_merger: MergePlan;
  resume_translator: string[];
}
export type Step = NodeName;

/** In the order the product runs them; the first three are one tailoring. */
export const STEPS = [
  'job_analyst',
  'gap_analyst',
  'writer',
  'cover_letter_writer',
  'profile_structurer',
  'profile_merger',
  'resume_translator',
] as const satisfies readonly Step[];
export const TAILORING = ['job_analyst', 'gap_analyst', 'writer'] as const;

/** The model the product runs each step on. */
export const PRODUCT_MODEL: Record<Step, string> = {
  job_analyst: PRODUCT_ROUTING.extractorModel,
  gap_analyst: PRODUCT_ROUTING.analystModel,
  writer: PRODUCT_ROUTING.writerModel,
  cover_letter_writer: PRODUCT_ROUTING.writerModel,
  profile_structurer: PRODUCT_ROUTING.extractorModel,
  profile_merger: PRODUCT_ROUTING.analystModel,
  resume_translator: PRODUCT_ROUTING.translatorModel,
};

/** The strings a first translation of this resume sends. */
export function translationTexts(c: BenchmarkCase): string[] {
  return textsToTranslate(
    translatableText(c.resume, {
      defaultHeadings: !hasTemplateCatalog(c.translate_to),
    }),
    new Map(),
  );
}

/**
 * Run one step of one case with the product's own code.
 *
 * Each step starts from the case's labelled inputs rather than the previous
 * step's output, so a step is measured alone: a change to the job analysis
 * cannot make the writer look better or worse.
 */
export async function runStep<S extends Step>(
  step: S,
  c: BenchmarkCase,
  llm: LlmPort,
  model: string,
): Promise<StepOutputs[S]> {
  // One step runs, so one model fills every tier.
  const routing: ModelRouting = {
    writerModel: model,
    analystModel: model,
    extractorModel: model,
    translatorModel: model,
  };
  const deps: PipelineDeps = { llm, routing };
  const pipeline = createPipeline(deps);

  const run: { [K in Step]: () => Promise<StepOutputs[K]> } = {
    job_analyst: async () => (await pipeline.readPosting(c.posting)).job_spec,
    gap_analyst: async () => {
      const { gap_report } = await makeGapAnalyst(deps)({
        resume_text: c.resume_text,
        job_text: c.posting,
        job_spec: c.job,
        gap_report: undefined,
        usage: [],
      });
      return gap_report as GapReport;
    },
    writer: async () => {
      for await (const event of pipeline.write({
        resume_text: c.resume_text,
        job_spec: c.job,
        gap_report: c.gap,
        answers: c.answers,
        grounding: rolesAsGrounding(c.gap.roles),
      })) {
        if (event.type === 'result') return event.tailored;
      }
      throw new Error('the writer produced no resume');
    },
    cover_letter_writer: async () => {
      for await (const event of pipeline.coverLetter({
        resume_text: c.resume_text,
        job_spec: c.job,
        answers: c.answers,
      })) {
        if (event.type === 'result') return event.letter;
      }
      throw new Error('the writer produced no letter');
    },
    profile_structurer: async () =>
      (await makeProfileStructurer(deps)(c.resume_text)).resume,
    profile_merger: async () =>
      (
        await makeProfileMerger(deps)({
          existing: c.resume,
          incoming: c.incoming,
        })
      ).plan,
    resume_translator: async () =>
      (
        await makeResumeTranslator(deps)({
          texts: translationTexts(c),
          target: c.translate_to,
        })
      ).translations,
  };
  return run[step]();
}
