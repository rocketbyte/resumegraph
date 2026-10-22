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

/** A whole-term pattern for each needle: never a match inside another word. */
function termsOf(needles: readonly (string | undefined)[]): RegExp[] {
  return needles
    .filter((v): v is string => Boolean(v && v.trim()))
    .map(
      (needle) =>
        new RegExp(
          `(?<![a-z0-9])${needle
            .trim()
            .toLowerCase()
            .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`,
        ),
    );
}

/**
 * Whether the writer reported this requirement as one it could not ground.
 *
 * `still_missing` is free text: the writer is told to put ungrounded
 * requirements there, not to emit ids, and it names them in its own words —
 * "Terraform (answer not tied to a role)" for the requirement "Use Terraform
 * for infrastructure as code". So an entry counts when it carries the id, the
 * requirement's text, or ANY of its keywords — the exact strings an ATS greps
 * for, which are also the words the writer reaches for.
 *
 * Matching on the id and the text alone missed nearly every entry the writer
 * actually wrote, so every answered requirement counted as closed and a
 * tailored resume scored 100% whatever the writer had flagged. The keywords
 * err the other way: an entry that mentions a keyword two requirements share
 * keeps both open, which understates the score rather than overstating it —
 * the direction a number a candidate trusts must err in.
 */
function reportedMissing(
  requirementId: string,
  requirement: Requirement | undefined,
  stillMissing: readonly string[],
): boolean {
  /*
   * As a whole term, never inside another word. A plain substring test read
   * the requirement `go` as reported missing whenever any entry mentioned
   * "Google" or "good", so an answered gap never counted as closed and the
   * tailored score came out equal to the original.
   */
  const terms = termsOf([
    requirementId,
    requirement?.text,
    ...(requirement?.keywords ?? []),
  ]);
  return stillMissing.some((entry) => {
    const haystack = entry.toLowerCase();
    return terms.some((term) => term.test(haystack));
  });
}

/**
 * Whether the tailored resume says what this requirement screens for: one of
 * its keywords, as a whole term, somewhere in the written text.
 *
 * The writer is told to use the posting's keywords wherever an answer grounds
 * them, so an answer that was worked in leaves one behind. One that left none
 * was not worked in — whatever the writer did or did not report — and the
 * score does not credit it. A requirement the spec does not carry has no
 * keywords to look for and is judged by the writer's report alone.
 */
function evidencedIn(
  text: string,
  requirement: Requirement | undefined,
): boolean {
  if (!requirement) return true;
  const haystack = text.toLowerCase();
  return termsOf(requirement.keywords).some((term) => term.test(haystack));
}

/**
 * The single rule for a weak requirement the interview may have closed:
 * answered (non-empty), not reported missing, and — when the tailored text is
 * at hand — actually present in it.
 */
function closedByInterview(
  requirementId: string,
  requirement: Requirement | undefined,
  answered: ReadonlySet<string>,
  stillMissing: readonly string[],
  tailoredText: string | undefined,
): boolean {
  if (!answered.has(requirementId)) return false;
  if (reportedMissing(requirementId, requirement, stillMissing)) return false;
  return tailoredText === undefined || evidencedIn(tailoredText, requirement);
}

/**
 * What the run concluded about ONE of the posting's requirements.
 *
 * `evidence` is the ORIGINAL audit — what `gap_analyst` found in the resume the
 * candidate uploaded. `covered` is the conclusion about the TAILORED resume, by
 * the rule {@link requirementOutcomes} documents. The two are kept apart
 * because they answer different questions and a reader of either one deserves
 * to know which they are looking at.
 *
 * `requirement` is absent when the gap report scored an id the job spec does not
 * carry. Its outcome still counts — see {@link requirementOutcomes} — it simply
 * has no text or keywords to show for it.
 *
 * Carries NO personal data: an id, two enums, a boolean, and the analyst's own
 * description of the posting.
 */
export interface RequirementOutcome {
  requirement_id: string;
  evidence: 'strong' | 'partial' | 'none';
  /** Whether the tailored resume evidences this requirement. */
  covered: boolean;
  requirement?: Requirement;
}

/**
 * Inputs for {@link requirementOutcomes}: the scoring inputs, plus whether
 * there IS a tailored resume to draw conclusions about.
 */
export interface RequirementOutcomeInput extends ScoreAfterTailoringInput {
  /**
   * Whether the writer has produced a resume.
   *
   * This exists because `stillMissing` cannot distinguish "the writer reported
   * nothing missing" from "there is no writer output yet", and the difference
   * decides the answer. Without it, a run that is still AWAITING ANSWERS would
   * credit every answered requirement as covered on the strength of the
   * question having been answered — crediting the resume for work nothing has
   * done yet, on the screen where the candidate is deciding what else to say.
   *
   * Defaults to `true`, so the two existing callers — which only ever run with
   * a result in hand — are unchanged.
   */
  tailored?: boolean;
}

/**
 * What the run concluded about each requirement, in the gap report's own order.
 *
 * The single rule, and the ONLY place it is written down:
 *
 * - evidence `strong` -> covered. The original resume already proved it.
 * - otherwise covered when the candidate ANSWERED (non-empty) and the writer did
 *   not report it in `still_missing`.
 * - otherwise a gap.
 *
 * ...except that with no tailored resume (`tailored: false`) only `strong`
 * counts, because the second clause is a conclusion about writer output that
 * does not exist yet.
 *
 * Built from `gapReport.matches`, joined to the spec by id — NOT from
 * `jobSpec.requirements`. The denominator already on screen is
 * `matches.length` (see {@link requirementCoverage}), and two lists a candidate
 * compares must be indexed from the same end. A match whose requirement is
 * missing from the spec therefore keeps its outcome and simply carries no
 * `requirement`.
 *
 * `requirementCoverage` is a count over this, so the figure beside the score and
 * anything drawn per-requirement cannot drift into disagreeing. That was the
 * point of extracting it.
 *
 * Reads no personal data — ids, an evidence enum, whether an answer is
 * non-empty, and the writer's list.
 */
export function requirementOutcomes({
  jobSpec,
  gapReport,
  answers,
  stillMissing,
  tailoredText,
  tailored = true,
}: RequirementOutcomeInput): RequirementOutcome[] {
  const requirementById = new Map(
    jobSpec.requirements.map((r) => [r.id, r] as const),
  );
  // Only that an answer EXISTS and is non-empty — never what it says.
  const answered = new Set(
    answers
      .filter((a) => a.answer.trim().length > 0)
      .map((a) => a.requirement_id),
  );

  return gapReport.matches.map((match) => {
    const requirement = requirementById.get(match.requirement_id);
    const base: RequirementOutcome = {
      requirement_id: match.requirement_id,
      evidence: match.evidence,
      covered: match.evidence === 'strong',
      ...(requirement ? { requirement } : {}),
    };
    if (base.covered || !tailored) return base;
    return closedByInterview(
      match.requirement_id,
      requirement,
      answered,
      stillMissing,
      tailoredText,
    )
      ? { ...base, covered: true }
      : base;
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
export function requirementCoverage(
  input: RequirementOutcomeInput,
): RequirementCoverage {
  /*
   * A COUNT over the per-requirement rule, not a second copy of it.
   *
   * This used to walk `gapReport.matches` itself, applying the same three
   * clauses `requirementOutcomes` now owns. Two copies of a rule is how the
   * figure beside the score comes to disagree with anything drawn per
   * requirement — and a candidate who can see both would be right to trust
   * neither. The iteration order, the loose `reportedMissing` match and the
   * `matches.length` denominator are unchanged, which is why `match-score.spec`
   * is the regression test for the extraction.
   */
  const outcomes = requirementOutcomes(input);
  return {
    total: outcomes.length,
    evidenced: outcomes.filter((o) => o.covered).length,
  };
}

/**
 * The gaps a candidate can still DO something about.
 *
 * A requirement qualifies when the writer reported it unevidenced **and** the
 * candidate was never asked about it, or was asked and did not answer. Those
 * are the only ones where more information could change the resume — and they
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
  /**
   * The tailored resume as plain text, when there is one. Read only for the
   * requirements' own keywords — whether the posting's words made it onto the
   * page — never for what the candidate said about themselves.
   */
  tailoredText?: string;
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
 * answered it, the writer did not report it still missing, and the tailored
 * resume carries one of its keywords.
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
 * It checks that an answered requirement the writer did not flag left the
 * posting's own words on the page — a keyword test, not a judgement of proof.
 * Verifying that would mean a second `gap_analyst` pass over the tailored resume
 * — a fourth LLM call on every completed run, forever, for a display number. See
 * the change's `design.md`, decision 1.
 */
export function scoreAfterTailoring({
  jobSpec,
  gapReport,
  answers,
  stillMissing,
  tailoredText,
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

    if (
      closedByInterview(
        match.requirement_id,
        requirement,
        answered,
        stillMissing,
        tailoredText,
      )
    ) {
      closedWeight += weight;
    }
  }

  // Nothing was weak: the original already matched everything the audit found,
  // and there is no headroom to earn. Also the division guard.
  if (weakWeight === 0) return Math.min(100, Math.max(0, Math.round(before)));

  const earned = ((100 - before) * closedWeight) / weakWeight;
  return Math.min(100, Math.max(before, Math.round(before + earned)));
}
