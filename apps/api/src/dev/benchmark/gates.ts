import { mean, type Results, type RunRecord } from './results.js';
import { comparesBlind } from './judge.js';
import type { Step } from './steps.js';

/**
 * What a result must score for a model, setting or prompt to be adopted
 * (`ai-cost-and-speed`, design D4). Quality only: cost is compared afterwards,
 * among those that pass.
 */
type Rule =
  /** Not adopted below (or above) this, whatever the baseline scored. */
  | { required: number }
  /** The baseline's own average, or better. */
  | { better: 'higher' | 'lower' }
  /** No worse than the baseline by more than its repeats differ. */
  | { better: 'higher' | 'lower'; within: 'spread' };

export const GATES: Record<Step, Record<string, Rule>> = {
  job_analyst: {
    requirements_found: { better: 'higher' },
    must_have_marks: { better: 'higher' },
  },
  gap_analyst: {
    evidence_agreement: { better: 'higher' },
    wrong_strong: { better: 'lower' },
  },
  writer: {
    unsupported_claims: { required: 0 },
    misplaced_answers: { required: 0 },
    invented_details: { better: 'lower' },
    answers_placed: { better: 'higher', within: 'spread' },
    roles_kept: { better: 'higher', within: 'spread' },
    must_have_keyword_coverage: { better: 'higher', within: 'spread' },
    lead_bullet_relevance: { better: 'higher', within: 'spread' },
    summary_proof: { better: 'higher', within: 'spread' },
    headline_strengths: { better: 'higher', within: 'spread' },
    skills_repeated: { better: 'lower', within: 'spread' },
    summary_repeats: { better: 'lower', within: 'spread' },
    limits_stated: { better: 'lower', within: 'spread' },
    figures_kept: { better: 'higher', within: 'spread' },
    terms_kept: { better: 'higher', within: 'spread' },
    jargon_phrases: { better: 'lower', within: 'spread' },
    first_person: { better: 'lower', within: 'spread' },
  },
  cover_letter_writer: {
    unsupported_claims: { required: 0 },
    invented_details: { better: 'lower' },
  },
  profile_structurer: { facts_exact: { required: 100 } },
  profile_merger: { decisions_correct: { required: 100 } },
  resume_translator: {
    strings_returned: { required: 100 },
    numbers_kept: { required: 100 },
    terms_kept: { required: 100 },
  },
};

/** The blind comparison is lost when the current version wins more than this. */
const MOST_LOST_COMPARISONS = 60;

/** A writer that needs its dearer fallback more often fails on cost and time. */
const MOST_FALLBACKS = 10;

/** Averages are of repeating decimals: equal ones may differ in the last digit. */
const EPSILON = 1e-9;

export interface GateFailure {
  measure: string;
  before: number;
  after: number;
}

const scores = (runs: readonly RunRecord[], measure: string): number[] =>
  runs.flatMap((run) => run.quality?.[measure] ?? []);

/** How far apart the baseline's own repeats are, averaged over the cases. */
function spreadOf(runs: readonly RunRecord[], measure: string): number {
  // A repeat with no score says nothing: as a zero it would allow anything.
  const repeats = [...new Set(runs.map((run) => run.repeat))]
    .map((repeat) =>
      scores(
        runs.filter((run) => run.repeat === repeat),
        measure,
      ),
    )
    .filter((scored) => scored.length > 0)
    .map(mean);
  return Math.max(...repeats) - Math.min(...repeats);
}

export const failedShare = (runs: readonly RunRecord[]): number =>
  mean(runs.map((run) => (run.succeeded ? 0 : 100)));

/** The share of runs whose last attempt went to another model than the first. */
const fallbackShare = (runs: readonly RunRecord[]): number =>
  mean(
    runs.map(({ attempts }) =>
      attempts.some((a) => a.model !== attempts[0].model) ? 100 : 0,
    ),
  );

/** Of the comparisons with a winner, the share the current version won. */
export function comparisonsLost(runs: readonly RunRecord[]): number | null {
  const decided = runs.filter((r) => r.preferred && r.preferred !== 'tie');
  if (decided.length === 0) return null;
  return mean(decided.map((r) => (r.preferred === 'current' ? 100 : 0)));
}

/**
 * Why `after` may not replace `before` for a step. Empty means it passes.
 *
 * Only cases both measured are compared, and a measure nobody took is a
 * failure: a gate that was not checked has not been passed.
 */
export function gateFailures(
  step: Step,
  before: Results,
  after: Results,
): GateFailure[] {
  const shared = (results: Results, other: Results) =>
    results.runs.filter(
      (run) =>
        run.step === step &&
        other.runs.some((r) => r.step === step && r.case === run.case),
    );
  const was = shared(before, after);
  const is = shared(after, before);
  const failures: GateFailure[] = [];
  const fail = (measure: string, from: number, to: number) =>
    failures.push({ measure, before: from, after: to });

  if (was.length === 0 || is.length === 0) {
    fail('not_measured', was.length, is.length);
    return failures;
  }
  if (failedShare(is) > failedShare(was) + EPSILON) {
    fail('failed_runs', failedShare(was), failedShare(is));
  }
  const unmeasured = (results: Results) =>
    results.cases.length * results.repeats -
    results.runs.filter((run) => run.step === step && !run.unjudged).length;
  if (unmeasured(before) > 0 || unmeasured(after) > 0) {
    fail('runs_missing', unmeasured(before), unmeasured(after));
  }
  const comparable = is.filter(
    (run) =>
      run.succeeded &&
      comparesBlind(step, run.repeat) &&
      was.some(
        (r) => r.succeeded && r.case === run.case && r.repeat === run.repeat,
      ),
  );
  const uncompared = comparable.filter((run) => !run.preferred).length;
  if (uncompared > 0) fail('comparisons_missing', 0, uncompared);

  for (const [measure, rule] of Object.entries(GATES[step])) {
    const from = scores(was, measure);
    const to = scores(is, measure);
    const [a, b] = [mean(from), mean(to)];
    if (to.length === 0 || (!('required' in rule) && from.length === 0)) {
      fail(measure, a, b);
    } else if ('required' in rule) {
      if (Math.abs(b - rule.required) > EPSILON) fail(measure, a, b);
    } else {
      const allowed = 'within' in rule ? spreadOf(was, measure) : 0;
      const worse = rule.better === 'higher' ? a - b : b - a;
      if (worse > allowed + EPSILON) fail(measure, a, b);
    }
  }
  if (step === 'writer' && fallbackShare(is) > MOST_FALLBACKS) {
    fail('fallbacks', MOST_FALLBACKS, fallbackShare(is));
  }
  const lost = comparisonsLost(is);
  if (lost !== null && lost > MOST_LOST_COMPARISONS) {
    fail('comparisons_lost', MOST_LOST_COMPARISONS, lost);
  }
  return failures;
}
