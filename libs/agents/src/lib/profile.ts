import {
  MergePlanSchema,
  ResumeObjectSchema,
  bulletRef,
  entryRef,
  matchDeterministically,
  validatePlan,
  type LlmMessage,
  type MergePlan,
  type ResumeObject,
} from '@resumegraph/core';
import { aiStep, stepMessages, type AiSteps } from './ai-steps.js';
import { callWithRepair } from './structured.js';
import { nodeSpan, usageAttributes } from './node-span.js';
import type { PipelineDeps } from './state.js';
import { withStepUsage, type StepUsage } from './step-usage.js';

/* ------------------------------------------------------------------ *
 * profile_structurer — resume text → a structured resume
 * ------------------------------------------------------------------ */

export interface StructureOutput {
  resume: ResumeObject;
  usage: StepUsage;
}

/**
 * `profile_structurer`: one document, one grounded call, one structured resume.
 *
 * The same class of work `resume-extractor` does one level down: not "what does
 * this PDF say" but "what shape does what it says have".
 */
export function makeProfileStructurer(deps: PipelineDeps) {
  return async (resumeText: string): Promise<StructureOutput> => {
    const step = aiStep('profile_structurer', deps.steps);
    return nodeSpan(deps, 'profile_structurer', step.model, async (span) => {
      const { value, usage } = await callWithRepair(
        deps.llm,
        ResumeObjectSchema,
        stepMessages(step, { resume: resumeText }),
        step,
        { maxRepairs: deps.repairAttempts },
      );
      span.setAttributes({
        ...usageAttributes(usage),
        // Counts only. Never a title, an employer, or a bullet.
        'cvgs.entries': value.experience.length,
      });
      return { resume: value, usage };
    });
  };
}

/* ------------------------------------------------------------------ *
 * profile_merger — which incoming entry is which existing one
 * ------------------------------------------------------------------ */

/**
 * The two sides, rendered as addressable text.
 *
 * Only the fields a matching decision turns on: employer, title, dates, and the
 * bullets. Contact details, links and education are not part of the question and
 * would be tokens spent to no purpose — and PII sent for no reason.
 */
function renderSide(resume: ResumeObject): string {
  const entries = resume.experience.map((exp, i) => {
    const bullets = exp.bullets
      .map((b, bi) => `    ${bulletRef(i, bi)}: ${b}`)
      .join('\n');
    return (
      `  ${entryRef(i)}: ${exp.title} @ ${exp.company} (${exp.start} – ${exp.end})` +
      (bullets ? `\n${bullets}` : '')
    );
  });
  return entries.join('\n') || '  (none)';
}

/**
 * The existing record leads: one candidate folds MANY documents into ONE
 * record, so the record is the part that repeats across calls.
 */
export function profileMergerMessages(
  existing: ResumeObject,
  incoming: ResumeObject,
  residue: readonly string[],
  steps?: AiSteps,
): LlmMessage[] {
  return stepMessages(aiStep('profile_merger', steps), {
    existing: renderSide(existing),
    incoming: renderSide(incoming),
    undecided: residue.join(', '),
  });
}

export interface MergeDecisionInput {
  existing: ResumeObject;
  incoming: ResumeObject;
}

export interface MergeDecisionOutput {
  plan: MergePlan;
  /** Absent when the deterministic rules settled everything — no call was made. */
  usage?: StepUsage;
}

/**
 * Decide how an incoming resume relates to the record.
 *
 * The deterministic rules run first and the model sees only what they could not
 * settle — and when they settle everything, **no model call is made at all**.
 * That is the common case: most re-uploads of one's own resume differ in wording,
 * not in which jobs they list.
 *
 * What comes back is validated against the identifiers that went in. A plan
 * naming anything else is rejected in full, which is why the merge cannot
 * introduce a sentence no source contains: there is no field in this output
 * through which prose could arrive, and no identifier it can invent that
 * survives.
 */
export function makeProfileMerger(deps: PipelineDeps) {
  return async (input: MergeDecisionInput): Promise<MergeDecisionOutput> => {
    const { existing, incoming } = input;
    const { plan, residue } = matchDeterministically(existing, incoming);
    if (residue.length === 0) return { plan };

    const step = aiStep('profile_merger', deps.steps);
    return nodeSpan(deps, 'profile_merger', step.model, async (span) => {
      const { value, usage } = await callWithRepair(
        deps.llm,
        MergePlanSchema,
        profileMergerMessages(existing, incoming, residue, deps.steps),
        step,
        { maxRepairs: deps.repairAttempts },
      );

      /*
       * The model was asked about the residue only, so its answer is merged with
       * what the rules already decided rather than replacing it. Decisions about
       * entries the rules settled are dropped: the rules are the more reviewable
       * authority, and a model contradicting a rule is not a reason to prefer it.
       */
      const decided = new Set(plan.entries.map((e) => e.incoming));
      const merged: MergePlan = {
        entries: [
          ...plan.entries,
          ...value.entries.filter(
            (e) => residue.includes(e.incoming) && !decided.has(e.incoming),
          ),
        ],
        bullets: [
          ...plan.bullets,
          ...value.bullets.filter(
            (b) => !plan.bullets.some((known) => known.incoming === b.incoming),
          ),
        ],
      };

      const check = validatePlan(merged, existing, incoming);
      if (!check.ok) {
        throw withStepUsage(new InvalidMergePlanError(check.reason), usage);
      }

      span.setAttributes({
        ...usageAttributes(usage),
        'cvgs.residue': residue.length,
        'cvgs.matched': merged.entries.filter((e) => e.same_as).length,
      });
      return { plan: merged, usage };
    });
  };
}

/**
 * A plan naming an identifier that was not in its input.
 *
 * Its own error type because it is a specific, expected failure of a specific
 * step — not a generic validation failure — and because the route that catches it
 * must be able to say "the merge could not be completed" without leaking what the
 * model said.
 */
export class InvalidMergePlanError extends Error {
  constructor(reason: string) {
    super(`merge plan rejected: ${reason}`);
    this.name = 'InvalidMergePlanError';
  }
}
