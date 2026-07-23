import type { GapReport, JobSpec, Question } from '@cvgs/core';

/**
 * Pure (no LLM) derivation of the interview questions from a gap report — the
 * TypeScript equivalent of the prototype's `interviewer` node, minus the pause.
 * `runs-api` calls this to build the ONE batched form; the web UI presents the
 * questions one at a time. Only weak requirements (non-empty question) appear.
 * `Question` is the shared contract type from `@cvgs/core`.
 */
export function deriveQuestions(
  gapReport: GapReport,
  jobSpec: JobSpec,
): Question[] {
  const byId = new Map(jobSpec.requirements.map((r) => [r.id, r]));
  return gapReport.matches
    .filter((m) => m.question.trim().length > 0)
    .map((m) => {
      const req = byId.get(m.requirement_id);
      return {
        requirement_id: m.requirement_id,
        requirement: req?.text ?? m.requirement_id,
        priority: req?.priority ?? 'must_have',
        evidence: m.evidence,
        question: m.question,
      };
    });
}
