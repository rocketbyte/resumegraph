import {
  type AnswerAttribution,
  type GapReport,
  type JobSpec,
  type LlmMessage,
  type RoleOption,
} from '@resumegraph/core';
import { aiStep, stepMessages, type AiSteps } from './ai-steps.js';

/*
 * What the tailoring steps' messages quote. The wording around it, and every
 * system prompt, is in `ai-steps.ts`.
 */

/**
 * The job spec as the later steps read it: a line per requirement, with what
 * the columns are said once. The same facts as JSON repeat every field name for
 * every requirement, and those names are paid for on every call.
 *
 * With a gap report, each line also says how well the resume proves it. Its
 * quoted proof and questions are left out: the resume and the answers, which
 * the writer also gets, already hold both.
 *
 * The role profile's measures are capped here, at render time: the schema only
 * ASKS for at most five, because a `maxItems` the provider does not enforce
 * would turn a sixth into a repair.
 */
export function renderJobSpec(jobSpec: JobSpec, gapReport?: GapReport): string {
  const { field, success_measures } = jobSpec.role_profile;
  const evidence = new Map(
    gapReport?.matches.map((m) => [m.requirement_id, m.evidence]),
  );
  const line = (label: string, value: string) =>
    value ? [`${label}: ${value}`] : [];
  return [
    ...line('Title', jobSpec.title),
    ...line('Company', jobSpec.company),
    ...line('Seniority', jobSpec.seniority),
    ...line('Field', field),
    ...line('Results are judged by', success_measures.slice(0, 5).join('; ')),
    `Requirements (id | priority | ${gapReport ? 'proof in the resume | ' : ''}requirement | keywords):`,
    ...jobSpec.requirements.map((r) =>
      [
        r.id,
        r.priority === 'must_have' ? 'must' : 'nice',
        ...(gapReport ? [evidence.get(r.id) ?? 'none'] : []),
        r.text,
        r.keywords.join(', '),
      ].join(' | '),
    ),
  ].join('\n');
}

/**
 * The resume goes FIRST, in its own message, with the cache breakpoint after it.
 *
 * Prompt caching is a prefix match, and the dominant usage pattern for this
 * product is one candidate tailoring ONE resume to MANY postings. Rendering the
 * resume before the posting-specific requirements makes
 * `tools + system + resume` a prefix that is byte-identical across every run for
 * that candidate, so the second and later runs read it at ~0.1x instead of
 * paying full price again. The prototype's order (requirements first) put the
 * volatile part in front and made the resume permanently uncacheable.
 */
export function gapAnalystMessages(
  jobSpec: JobSpec,
  resumeText: string,
  steps?: AiSteps,
): LlmMessage[] {
  return stepMessages(aiStep('gap_analyst', steps), {
    resume: resumeText,
    role: renderJobSpec(jobSpec),
  });
}

export interface WriterAnswer {
  requirement_id: string;
  question: string;
  answer: string;
  /** Where the candidate said it happened. Absent ⇒ they were never asked. */
  attribution?: AnswerAttribution;
  /** The roles the attribution names, as the candidate saw them when choosing. */
  roles?: readonly RoleOption[];
}

/**
 * Where one answer happened, as a line the writer can act on.
 *
 * Rendered as the employer and title the writer is already holding in the
 * resume, not as the role key: the key is an identity for our pure functions,
 * and asking a model to match opaque strings buys nothing but repair attempts.
 * A key the record no longer resolves is reported as unplaced rather than
 * guessed at — the same degradation `reconcileAttribution` applies everywhere.
 */
/**
 * Rendered for BOTH grounded writers. A cover letter names employers in prose —
 * "at Acme I ran the estate" — so an answer attributed to the wrong job is the
 * same misstatement there as in a bullet, in the document a human reads most
 * closely. One helper, one format, one rule.
 */
function renderAttribution(answer: WriterAnswer): string {
  const attribution = answer.attribution;
  if (!attribution)
    return 'WHERE: not tied to one role (the candidate was not asked)';
  switch (attribution.kind) {
    case 'outside_work':
      return 'WHERE: outside employment (personal project, open source, volunteering) — not tied to one role';
    case 'role_not_in_record':
      return 'WHERE: a job not listed in this resume — not tied to one role';
    case 'general':
      return 'WHERE: across their career, not tied to one role';
    case 'roles': {
      const byKey = new Map((answer.roles ?? []).map((r) => [r.role_key, r]));
      const named = attribution.role_keys
        .map((key) => byKey.get(key))
        .filter((role): role is RoleOption => role !== undefined)
        .map(
          (role) =>
            `${role.title} @ ${role.company} (${role.start} – ${role.end})`,
        );
      return named.length > 0
        ? `WHERE: ${named.join('; ')}`
        : 'WHERE: a role no longer in this resume — not tied to one role';
    }
  }
}

/** The answers as both writers read them. */
export function renderAnswers(answers: readonly WriterAnswer[]): string {
  return (
    answers
      .map(
        (a) =>
          `[${a.requirement_id}] Q: ${a.question}\nA: ${a.answer}\n${renderAttribution(a)}`,
      )
      .join('\n\n') || '(none)'
  );
}

/** Same order as `gapAnalystMessages`: the resume, which repeats, leads. */
export function writerMessages(
  jobSpec: JobSpec,
  gapReport: GapReport,
  answers: WriterAnswer[],
  resumeText: string,
  steps?: AiSteps,
): LlmMessage[] {
  const ids = (of: WriterAnswer[]) =>
    of.map((a) => a.requirement_id).join(', ');
  const inRole = (a: WriterAnswer) => a.attribution?.kind === 'roles';
  return stepMessages(aiStep('writer', steps), {
    resume: resumeText,
    role: renderJobSpec(jobSpec, gapReport),
    answers: renderAnswers(answers),
    toPlace: ids(answers.filter(inRole)),
    forSummary: ids(answers.filter((a) => !inRole(a))),
  });
}
