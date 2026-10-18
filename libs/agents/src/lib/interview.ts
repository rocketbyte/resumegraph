import {
  roleOptions,
  type GapReport,
  type JobSpec,
  type Question,
  type ResumeObject,
} from '@resumegraph/core';

/**
 * Pure (no LLM) derivation of the interview questions from a gap report — the
 * TypeScript equivalent of the prototype's `interviewer` node, minus the pause.
 * `runs-api` calls this to build the ONE batched form; the web UI presents the
 * questions one at a time. Only weak requirements (non-empty question) appear.
 * `Question` is the shared contract type from `@resumegraph/core`.
 *
 * `grounding` is the structured career record the run is based on, when there is
 * one. Its roles become the closed set of places an answer can be attributed to,
 * which is what stops the `writer` choosing on the candidate's behalf and stops
 * the merge folding that choice into the record as fact.
 *
 * Omitting it yields no options, and that is a correct state rather than a
 * degraded one: a candidate tailoring a one-off upload with no career record has
 * no roles the system can name, so their answers stay unplaced — free to
 * strengthen the summary and the skills, never to become a bullet under an
 * employer nobody named. Building the record is what unlocks placement, and that
 * flow is already owned by `global-resume-surface` and `profile-ingestion`.
 */
export function deriveQuestions(
  gapReport: GapReport,
  jobSpec: JobSpec,
  grounding?: ResumeObject,
): Question[] {
  const byId = new Map(jobSpec.requirements.map((r) => [r.id, r]));
  const role_options = grounding ? roleOptions(grounding) : [];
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
        role_options,
      };
    });
}
