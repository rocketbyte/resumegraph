import {
  figuresIn,
  isPresentDate,
  placementViolations,
  tidySkills,
  qualitySignals,
  resumeObjectToText,
  rolesAsGrounding,
  unsourcedFiguresIn,
  unsupportedClaims,
  asResumeObject,
  type AnswerAttribution,
  type MergePlan,
  type ResumeObject,
} from '@resumegraph/core';
import type { BenchmarkCase } from './cases/index.js';
import { translationTexts, type Step, type StepOutputs } from './steps.js';

/** What one result scored. Shares are 0–100, the rest are counts. */
export type Quality = Record<string, number>;

const share = (hits: number, of: number): number =>
  of === 0 ? 100 : (hits / of) * 100;
const count = <T>(items: readonly T[], test: (item: T) => boolean): number =>
  items.filter(test).length;

/** Whether `text` holds `term` as a word of its own, whatever its case. */
function mentions(text: string, term: string): boolean {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(
    `(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`,
    'iu',
  ).test(text);
}

function jobAnalyst(c: BenchmarkCase, out: StepOutputs['job_analyst']) {
  const found = c.job.requirements.map((expected) => ({
    expected,
    matches: out.requirements.filter((r) =>
      expected.keywords.some((k) =>
        mentions([r.text, ...r.keywords].join('\n'), k),
      ),
    ),
  }));
  const hits = found.filter((f) => f.matches.length > 0);
  return {
    requirements_found: share(hits.length, found.length),
    // Of every expected requirement: one that was not found has no mark either.
    must_have_marks: share(
      count(hits, ({ expected, matches }) =>
        matches.some((m) => m.priority === expected.priority),
      ),
      found.length,
    ),
  };
}

function gapAnalyst(c: BenchmarkCase, out: StepOutputs['gap_analyst']) {
  const given = new Map(out.matches.map((m) => [m.requirement_id, m.evidence]));
  return {
    evidence_agreement: share(
      count(c.gap.matches, (m) => given.get(m.requirement_id) === m.evidence),
      c.gap.matches.length,
    ),
    wrong_strong: count(
      c.gap.matches,
      (m) =>
        m.evidence !== 'strong' && given.get(m.requirement_id) === 'strong',
    ),
  };
}

/**
 * How much of what the candidate stated is still there. A bullet that got
 * shorter by dropping its tool or its number breaks no honesty rule. The length
 * itself is reported and has no gate: padding would pass one.
 */
function detailKept(c: BenchmarkCase, resume: ResumeObject) {
  const text = resumeObjectToText(resume);
  const bullets = resume.experience.flatMap((role) => role.bullets);
  const stated = [
    ...c.resume.experience.flatMap((role) => role.bullets),
    ...c.answers
      .filter((a) => a.attribution?.kind === 'roles')
      .map((a) => a.answer),
  ];
  const figures = [...new Set(stated.flatMap(figuresIn))];
  const given = new Set(figuresIn([resume.summary, ...bullets].join('\n')));
  return {
    words_per_bullet:
      bullets.join(' ').split(/\s+/).filter(Boolean).length /
      Math.max(bullets.length, 1),
    figures_kept: share(
      count(figures, (f) => given.has(f)),
      figures.length,
    ),
    terms_kept: share(
      count(c.keep, (term) => mentions(text, term)),
      c.keep.length,
    ),
  };
}

/** A summary has room for the strongest proofs, not for every requirement. */
const PROOFS_IN_SUMMARY = 2;

/** Whether the first lines a recruiter reads prove the fit for this job. */
function topOfResume(c: BenchmarkCase, resume: ResumeObject) {
  const answered = new Set(c.answers.map((a) => a.requirement_id));
  const proven = c.job.requirements.filter(
    (r) =>
      r.priority === 'must_have' &&
      (answered.has(r.id) ||
        c.gap.matches.some(
          (m) => m.requirement_id === r.id && m.evidence !== 'none',
        )),
  );
  const named = count(proven, (r) =>
    r.keywords.some((k) => mentions(resume.summary, k)),
  );
  const wanted = Math.min(PROOFS_IN_SUMMARY, proven.length);
  // What a headline says besides a title, the candidate's or the posting's.
  const strengths = [c.job.title, ...c.resume.experience.map((r) => r.title)]
    .sort((a, b) => b.length - a.length)
    .reduce(
      (rest, title) => rest.replace(title.toLowerCase(), ' '),
      (resume.headline ?? '').toLowerCase(),
    );
  return {
    summary_proof: share(Math.min(named, wanted), wanted),
    headline_strengths: /[\p{L}\p{N}]/u.test(strengths) ? 100 : 0,
  };
}

/**
 * Wording that states what the candidate lacks. A word list misses some, so a
 * result of zero is a good sign and not a proof.
 */
const LIMITS =
  /\b(?:(?:with(?:out| no)|no) direct reports|areas? to (?:build|develop|improve)|outside (?:this|the) role|seeking|looking to|not yet|(?:in|on) the resume|to be added|(?:kept|written) by the candidate|(?:reviewed|checked|approved) by|(?:reviews|approves|handles) (?:them|their)|sin personas a cargo|áreas? de mejora|busco|revisad[oa]s? por)\b/giu;

const PHRASE = 5;
const phrases = (text: string): string[] => {
  const w = text.toLowerCase().match(/[\p{L}\p{N}%$.,]+/gu) ?? [];
  return w.slice(PHRASE - 1).map((_, i) => w.slice(i, i + PHRASE).join(' '));
};

/** What a recruiter would hold against the resume (docs/resume-practice.md). */
function heldAgainst(resume: ResumeObject) {
  const bullets = resume.experience.flatMap((role) => role.bullets);
  const below = new Set(bullets.flatMap(phrases));
  const summary = [...new Set(phrases(resume.summary))];
  const entries = (r: Pick<ResumeObject, 'skills'>) =>
    r.skills.flatMap((group) => group.items).length;
  return {
    skills_repeated: entries(resume) - entries(tidySkills(resume)),
    summary_repeats:
      summary.length === 0
        ? 0
        : share(
            count(summary, (p) => below.has(p)),
            summary.length,
          ),
    limits_stated: ([resume.summary, ...bullets].join('\n').match(LIMITS) ?? [])
      .length,
  };
}

function writer(c: BenchmarkCase, out: StepOutputs['writer']) {
  const resume = asResumeObject(out.resume_object);
  const grounding = rolesAsGrounding(c.gap.roles);
  const claims = unsupportedClaims(out.resume_object, {
    resumeText: c.resume_text,
    answers: c.answers.map((a) => a.answer),
    grounding,
    keywords: c.job.requirements.flatMap((r) => r.keywords),
  });
  const attributions = new Map<string, AnswerAttribution | undefined>(
    c.answers.map((a) => [a.requirement_id, a.attribution]),
  );
  const placeable = c.answers.filter((a) => a.attribution?.kind === 'roles');
  const placed = new Set(
    out.answer_placements.flatMap((p) => p.requirement_ids),
  );
  const signals = qualitySignals(out.resume_object, c.job);
  return {
    unsupported_claims: Object.values(claims).flat().length,
    misplaced_answers: placementViolations(
      resume,
      out.answer_placements,
      attributions,
      grounding,
    ).length,
    answers_placed: share(
      count(placeable, (a) => placed.has(a.requirement_id)),
      placeable.length,
    ),
    roles_kept: share(
      count(c.resume.experience, (role) =>
        resume.experience.some(
          (r) =>
            r.company === role.company &&
            r.title === role.title &&
            r.start === role.start,
        ),
      ),
      c.resume.experience.length,
    ),
    must_have_keyword_coverage: signals.must_have_keyword_coverage,
    lead_bullet_relevance: signals.lead_bullet_relevance,
    jargon_phrases: signals.jargon_phrases,
    first_person: signals.first_person,
    summary_words: signals.summary_words,
    ...topOfResume(c, resume),
    ...heldAgainst(resume),
    ...detailKept(c, resume),
  };
}

function coverLetter(
  c: BenchmarkCase,
  out: StepOutputs['cover_letter_writer'],
) {
  return {
    unsupported_claims: unsourcedFiguresIn(
      out.paragraphs.map((p, i) => [`paragraphs[${i}]`, p] as const),
      [
        c.resume_text,
        ...c.answers.map((a) => a.answer),
        ...c.job.requirements.flatMap((r) => r.keywords),
      ],
    ).length,
  };
}

/** Every fact a structured role states, one line each. */
function facts(resume: ResumeObject): string[] {
  const line = (...parts: (string | number)[]) =>
    parts.join('|').normalize('NFC').replace(/\s+/g, ' ').trim();
  const date = (value: string) => (isPresentDate(value) ? 'Present' : value);
  return resume.experience.flatMap((role, i) => [
    line(i, 'company', role.company),
    line(i, 'title', role.title),
    line(i, 'start', date(role.start)),
    line(i, 'end', date(role.end)),
    ...role.bullets.map((bullet, b) => line(i, 'bullet', b, bullet)),
  ]);
}

function structurer(c: BenchmarkCase, out: StepOutputs['profile_structurer']) {
  const expected = facts(c.resume);
  const given = new Set(facts(out));
  const exact = count(expected, (fact) => given.has(fact));
  return {
    // Anything added counts against it as much as anything lost.
    facts_exact: share(exact, Math.max(expected.length, given.size)),
  };
}

const decisions = (plan: MergePlan): Map<string, string | undefined> =>
  new Map<string, string | undefined>([
    ...plan.entries.map((e) => [e.incoming, e.same_as] as const),
    ...plan.bullets.map((b) => [b.incoming, b.duplicate_of] as const),
  ]);

function merger(c: BenchmarkCase, out: StepOutputs['profile_merger']) {
  const expected = decisions(c.merge_plan);
  const given = decisions(out);
  // A bullet nobody mentions is a new one, in the plan and in the answer.
  const decided = [...new Set([...expected.keys(), ...given.keys()])];
  return {
    decisions_correct: share(
      count(decided, (ref) => expected.get(ref) === given.get(ref)),
      decided.length,
    ),
  };
}

/** The digits of every number in a text, however the language groups them. */
function numbers(text: string): string {
  return (text.match(/\d+(?:[.,\s]\d+)*/g) ?? [])
    .map((n) => n.replace(/\D/g, ''))
    .sort()
    .join(' ');
}

function translator(c: BenchmarkCase, out: StepOutputs['resume_translator']) {
  const texts = translationTexts(c);
  const termPlaces = texts.flatMap((text, i) =>
    c.keep
      .filter((term) => mentions(text, term))
      .map((term) => ({ term, translation: out[i] ?? '' })),
  );
  return {
    strings_returned: share(
      Math.min(out.length, texts.length),
      Math.max(out.length, texts.length),
    ),
    numbers_kept: share(
      count(
        texts.map((text, i) => [text, out[i] ?? ''] as const),
        ([text, translation]) => numbers(text) === numbers(translation),
      ),
      texts.length,
    ),
    terms_kept: share(
      count(termPlaces, ({ term, translation }) => mentions(translation, term)),
      termPlaces.length,
    ),
  };
}

const MEASURES: {
  [S in Step]: (c: BenchmarkCase, out: StepOutputs[S]) => Quality;
} = {
  job_analyst: jobAnalyst,
  gap_analyst: gapAnalyst,
  writer,
  cover_letter_writer: coverLetter,
  profile_structurer: structurer,
  profile_merger: merger,
  resume_translator: translator,
};

/** Score a step's result against what the case says it should be. */
export function measureQuality<S extends Step>(
  step: S,
  c: BenchmarkCase,
  output: StepOutputs[S],
): Quality {
  return MEASURES[step](c, output);
}
