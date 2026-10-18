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
import { callWithRepair } from './structured.js';
import { nodeSpan, usageAttributes } from './node-span.js';
import type { NodeUsage, PipelineDeps } from './state.js';

/** Usage for a profile call (same shape as a node, without the node tag). */
export type ProfileUsage = Omit<NodeUsage, 'node'>;

/* ------------------------------------------------------------------ *
 * profile_structurer — resume text → a structured resume
 * ------------------------------------------------------------------ */

/**
 * Deliberately NOT the writer's prompt with the job removed.
 *
 * The writer's job is to REWRITE toward a target using the candidate's answers.
 * This one has no target and no answers: it re-shapes one document into the
 * product's structure and adds nothing. So it says so in the strongest terms
 * available, and the `GUIDE` is **not** injected — the guide is a rulebook about
 * how a tailored resume should READ (quantify, use posting keywords, cut the
 * weak verbs), and applying it here would be an instruction to improve the text,
 * which is an instruction to write.
 */
export const PROFILE_STRUCTURER_SYSTEM =
  'You convert one resume document into a structured object. This is a ' +
  'TRANSCRIPTION task, not a writing task.\n\n' +
  'Copy what the document says. Do NOT rewrite, improve, summarize, expand, ' +
  'or re-word any bullet, title, or summary — reproduce the wording as it ' +
  'appears. Do NOT add a role, a bullet, a date, a degree, a skill, or a ' +
  'metric the document does not contain. If a field is absent from the ' +
  'document, leave it absent: an empty summary is correct when the document ' +
  'has none, and a missing email is correct when the document shows none. ' +
  'Never guess a date; if a document gives only a year, use that year.\n\n' +
  'Output the structured resume object (name, contact, links, headline, ' +
  'summary, skills grouped by category, experience entries with ' +
  'company/title/location/start/end/bullets/tech, education entries with ' +
  'school/degree/field/location/start/end, certifications).';

export function profileStructurerMessages(resumeText: string): LlmMessage[] {
  return [
    { role: 'system', content: PROFILE_STRUCTURER_SYSTEM },
    { role: 'user', content: `RESUME DOCUMENT:\n${resumeText}` },
  ];
}

export interface StructureOutput {
  resume: ResumeObject;
  usage: ProfileUsage;
}

/**
 * `profile_structurer`: one document, one grounded call, one structured resume.
 *
 * Routed to the **extractor** tier. This is the same class of work
 * `resume-extractor` already does one level down — not "what does this PDF say"
 * but "what shape does what it says have" — and routing it to the writer tier
 * would pay writer prices for extraction.
 */
export function makeProfileStructurer(deps: PipelineDeps) {
  return async (resumeText: string): Promise<StructureOutput> => {
    const model = deps.routing.extractorModel;
    return nodeSpan(deps, 'profile_structurer', model, async (span) => {
      const { value, usage, attempts } = await callWithRepair(
        deps.llm,
        ResumeObjectSchema,
        profileStructurerMessages(resumeText),
        { model },
        deps.repairAttempts,
      );
      span.setAttributes({
        ...usageAttributes(usage, attempts),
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

export const PROFILE_MERGER_SYSTEM =
  'You decide which roles in an INCOMING resume are the same roles already in ' +
  'an EXISTING career record.\n\n' +
  'You do not write anything. Your entire output is a set of decisions over ' +
  'the identifiers you were given:\n' +
  '- For each incoming entry you are asked about: either it is the same role ' +
  'as one existing entry (give that entry’s identifier), or it is a role ' +
  'the record does not hold (give no identifier).\n' +
  '- For each incoming bullet: either an existing bullet already states the ' +
  'same thing (give that bullet’s identifier), or it does not.\n\n' +
  'Two entries are the SAME role when they are one continuous job at one ' +
  'employer. A promotion at the same employer is a DIFFERENT entry. Two ' +
  'separate stints at the same employer are DIFFERENT entries. Differing ' +
  'dates or a differing job title do NOT stop two entries being the same role ' +
  'if they plainly describe one job — the disagreement is recorded and the ' +
  'candidate resolves it.\n\n' +
  'Only use identifiers that appear in the input. Never output an identifier ' +
  'you were not given.';

/**
 * The two sides, rendered as addressable text.
 *
 * Only the fields a matching decision turns on: employer, title, dates, and the
 * bullets. Contact details, links and education are not part of the question and
 * would be tokens spent to no purpose — and PII sent for no reason.
 */
function renderSide(label: string, resume: ResumeObject): string {
  const entries = resume.experience.map((exp, i) => {
    const bullets = exp.bullets
      .map((b, bi) => `    ${bulletRef(i, bi)}: ${b}`)
      .join('\n');
    return (
      `  ${entryRef(i)}: ${exp.title} @ ${exp.company} (${exp.start} – ${exp.end})` +
      (bullets ? `\n${bullets}` : '')
    );
  });
  return `${label}:\n${entries.join('\n') || '  (none)'}`;
}

export function profileMergerMessages(
  existing: ResumeObject,
  incoming: ResumeObject,
  residue: readonly string[],
): LlmMessage[] {
  return [
    { role: 'system', content: PROFILE_MERGER_SYSTEM },
    {
      /*
       * The existing record leads and carries the cache breakpoint, the same
       * stable-prefix-first ordering the writer and the cover letter use: one
       * candidate folds MANY documents into ONE record, so the record is the
       * part that repeats across calls.
       */
      role: 'user',
      content: renderSide('EXISTING CAREER RECORD', existing),
      cacheBreakpoint: true,
    },
    {
      role: 'user',
      content:
        `${renderSide('INCOMING RESUME', incoming)}\n\n` +
        `DECIDE ONLY THESE INCOMING ENTRIES: ${residue.join(', ')}`,
    },
  ];
}

export interface MergeDecisionInput {
  existing: ResumeObject;
  incoming: ResumeObject;
}

export interface MergeDecisionOutput {
  plan: MergePlan;
  /** Absent when the deterministic rules settled everything — no call was made. */
  usage?: ProfileUsage;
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

    const model = deps.routing.analystModel;
    return nodeSpan(deps, 'profile_merger', model, async (span) => {
      const { value, usage, attempts } = await callWithRepair(
        deps.llm,
        MergePlanSchema,
        profileMergerMessages(existing, incoming, residue),
        { model },
        deps.repairAttempts,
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
      if (!check.ok) throw new InvalidMergePlanError(check.reason);

      span.setAttributes({
        ...usageAttributes(usage, attempts),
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
