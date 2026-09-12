import type { GapReport } from './gap.js';
import type { JobSpec, Requirement } from './job.js';

/**
 * How much more a `must_have` counts than a `nice_to_have`.
 *
 * A judgement, not a measurement — but a requirement that gets a resume
 * rejected when absent is plainly not worth the same as one that does not, and
 * `priority` is already in the job spec. One constant in one place, so tuning it
 * touches no surface.
 */
const MUST_HAVE_WEIGHT = 2;
const NICE_TO_HAVE_WEIGHT = 1;

function weightOf(requirement: Requirement | undefined): number {
  return requirement?.priority === 'must_have'
    ? MUST_HAVE_WEIGHT
    : NICE_TO_HAVE_WEIGHT;
}

/**
 * Whether the writer reported this requirement as one it could not ground.
 *
 * `still_missing` is free text: the writer is told to put ungrounded
 * requirements there, not to emit ids. Matching on the id OR the requirement
 * text is therefore deliberately loose, and the alternative — changing the
 * writer's output schema so it emits ids — is a prompt change, a model-output
 * change, and a re-tuning risk on the most expensive call in the run, for a
 * display number.
 *
 * The failure mode is one-directional and bounded: a missed match counts a
 * flagged requirement as closed, so the score is slightly generous. It can never
 * go the other way, because this test cannot invent a `still_missing` entry.
 */
function reportedMissing(
  requirementId: string,
  requirement: Requirement | undefined,
  stillMissing: readonly string[],
): boolean {
  const needles = [requirementId, requirement?.text]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map((v) => v.trim().toLowerCase());

  return stillMissing.some((entry) => {
    const haystack = entry.toLowerCase();
    return needles.some((needle) => haystack.includes(needle));
  });
}

export interface RequirementCoverage {
  /** Every requirement `gap_analyst` scored — one per requirement in the spec. */
  total: number;
  /**
   * How many the tailored resume evidences: the ones the ORIGINAL already
   * proved, plus the weak ones the candidate answered and the writer did not
   * report still missing.
   */
  evidenced: number;
}

/**
 * How many of the posting's requirements the tailored resume evidences.
 *
 * The same rule `scoreAfterTailoring` runs on, reported as a count rather than
 * folded into a percentage — a candidate reads "24 of 31" as a fact about the
 * posting; they read a percentage as a grade. Sharing the rule is the point: a
 * count that disagreed with the score beside it would make both suspect.
 *
 * This exists because the obvious figure does NOT: the client's `job.keywords`
 * is capped at eight for display, so `n / 8` would put a denominator on screen
 * that means "how many keywords we show" rather than "how many the posting has".
 * Requirements are the real denominator, and they are what the audit is actually
 * about.
 *
 * Reads no personal data — requirement ids, an evidence enum, whether an answer
 * is non-empty, and the writer's list.
 */
export function requirementCoverage({
  jobSpec,
  gapReport,
  answers,
  stillMissing,
}: ScoreAfterTailoringInput): RequirementCoverage {
  const requirementById = new Map(
    jobSpec.requirements.map((r) => [r.id, r] as const),
  );
  const answered = new Set(
    answers
      .filter((a) => a.answer.trim().length > 0)
      .map((a) => a.requirement_id),
  );

  let evidenced = 0;
  for (const match of gapReport.matches) {
    if (match.evidence === 'strong') {
      evidenced += 1;
      continue;
    }
    const requirement = requirementById.get(match.requirement_id);
    if (!answered.has(match.requirement_id)) continue;
    if (reportedMissing(match.requirement_id, requirement, stillMissing)) {
      continue;
    }
    evidenced += 1;
  }

  return { total: gapReport.matches.length, evidenced };
}

/**
 * The gaps a candidate can still DO something about.
 *
 * A requirement qualifies when the writer reported it unevidenced **and** the
 * candidate was never asked about it, or was asked and did not answer. Those
 * are the only ones where more information could change the résumé — and they
 * are what makes the "still not evidenced" list an offer rather than a verdict.
 *
 * Computed from the STRUCTURED requirements, never by parsing `still_missing`
 * itself. That field is the writer's own prose — the schema calls it "a list of
 * requirements that could not be honestly covered" and the model writes it in
 * whatever words it likes — which is exactly why `reportedMissing` above
 * matches loosely against both a requirement's id and its text. Reading ids out
 * of it directly would work until a model phrased one differently.
 *
 * A requirement the candidate ALREADY answered is deliberately excluded even
 * when it is still reported missing. They told us what they had and the writer
 * judged it insufficient to ground a claim; asking the same question again
 * invites them to keep re-answering until the model relents, which is the one
 * thing a product that refuses to invent experience must not offer. It is also
 * what bounds the work: every gap can be answered once, so the offer always
 * runs out.
 */
export function unclosedGaps({
  jobSpec,
  answers,
  stillMissing,
}: {
  jobSpec: JobSpec;
  answers: readonly { requirement_id: string; answer: string }[];
  stillMissing: readonly string[];
}): string[] {
  const answered = new Set(
    answers
      .filter((a) => a.answer.trim().length > 0)
      .map((a) => a.requirement_id),
  );
  return jobSpec.requirements
    .filter((r) => !answered.has(r.id))
    .filter((r) => reportedMissing(r.id, r, stillMissing))
    .map((r) => r.id);
}

export interface ScoreAfterTailoringInput {
  jobSpec: JobSpec;
  gapReport: GapReport;
  /**
   * The candidate's answers. Only `requirement_id` and whether `answer` is
   * non-empty are read — never the answer's content, which is PII.
   */
  answers: readonly { requirement_id: string; answer: string }[];
  /** The writer's `still_missing` list. */
  stillMissing: readonly string[];
}

/**
 * The tailored resume's match against the posting, derived — never asked of a
 * model (`tailored-match-score`, #27).
 *
 * The problem this solves: `gap_report.match_score` scores the resume the
 * candidate UPLOADED, as its own field description says, and that number was the
 * only one the product had. So the moment the score mattered most — "did the
 * tailoring help?" — it answered a different question.
 *
 *     after = before + (100 - before) x (closed weight / weak weight)
 *
 * A requirement is CLOSED when it was weak (`partial`/`none`), the candidate
 * answered it, and the writer did not report it still missing.
 *
 * Four properties, each deliberate:
 *
 * - **Never decreases.** The writer only adds content it can ground and never
 *   removes what the original proved, so a tailored resume cannot match the
 *   posting less well. A score that could drop would report noise in this
 *   derivation as regression in the resume.
 * - **Bounded by the headroom the original left.** A resume that started at 90
 *   can gain at most 10. Closing everything yields exactly 100; closing nothing
 *   yields exactly `before`.
 * - **Anchored to the model's own number.** `before` is `gap_analyst`'s
 *   judgement and the delta is arithmetic. Deriving both ends would be a cleaner
 *   theory and a worse product: two numbers a user compares must share an origin.
 * - **Reads no personal data.** Requirement ids, priorities, an evidence enum,
 *   whether an answer is non-empty, and the writer's list. No resume text, no
 *   answer content.
 *
 * What it does NOT claim: this is not a re-audit of what was actually written.
 * It infers that an answered requirement the writer did not flag was worked in.
 * Verifying that would mean a second `gap_analyst` pass over the tailored resume
 * — a fourth LLM call on every completed run, forever, for a display number. See
 * the change's `design.md`, decision 1.
 */
export function scoreAfterTailoring({
  jobSpec,
  gapReport,
  answers,
  stillMissing,
}: ScoreAfterTailoringInput): number {
  const before = gapReport.match_score;

  const requirementById = new Map(
    jobSpec.requirements.map((r) => [r.id, r] as const),
  );
  // Only that an answer EXISTS and is non-empty — never what it says.
  const answered = new Set(
    answers
      .filter((a) => a.answer.trim().length > 0)
      .map((a) => a.requirement_id),
  );

  let weakWeight = 0;
  let closedWeight = 0;

  for (const match of gapReport.matches) {
    if (match.evidence === 'strong') continue;

    const requirement = requirementById.get(match.requirement_id);
    const weight = weightOf(requirement);
    weakWeight += weight;

    if (!answered.has(match.requirement_id)) continue;
    if (reportedMissing(match.requirement_id, requirement, stillMissing)) {
      continue;
    }
    closedWeight += weight;
  }

  // Nothing was weak: the original already matched everything the audit found,
  // and there is no headroom to earn. Also the division guard.
  if (weakWeight === 0) return Math.min(100, Math.max(0, Math.round(before)));

  const earned = ((100 - before) * closedWeight) / weakWeight;
  return Math.min(100, Math.max(before, Math.round(before + earned)));
}
