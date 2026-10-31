import { z } from 'zod';
import type { ResumeObject } from '@resumekit/schema';

/**
 * Skills assessments (`skills-assessments-core`, #146): the candidate tests
 * the skills their own career profile claims, gets an honest score, and may
 * publish it on their resume links.
 *
 * Topics are derived here, in code, from the profile's skills groups — never by
 * a model, so a topic is always something the candidate claimed. Questions come
 * from the `AssessmentProvider` port; answers are graded there and never kept.
 */

/** A skill longer than this is a sentence, not a topic. */
export const ASSESSMENT_TOPIC_MAX_LENGTH = 60;
/** The most topics one profile yields. */
export const ASSESSMENT_MAX_TOPICS = 40;
/** Seven per level: 21 questions, about 21 minutes. */
export const ASSESSMENT_QUESTIONS_PER_LEVEL = 7;
/** The most scores a public link shows. */
export const PUBLISHED_SCORES_MAX = 12;
/** The most questions behind a topic. The provider's own caps can only lower it. */
export const ASSESSMENT_POOL_SIZE = 100;
/** Who the questions are written for, and how. Fixed: part of what identifies a pool. */
export const ASSESSMENT_AUDIENCE = 'adults';
export const ASSESSMENT_TONE = 'professional';

/** Languages a test can be taken in. Each has its own pool and its own place in it. */
export const ASSESSMENT_LANGUAGES = [
  'en',
  'es',
  'zh',
  'hi',
  'pt',
  'fr',
  'de',
  'ja',
] as const;
export const AssessmentLanguageSchema = z.enum(ASSESSMENT_LANGUAGES);
export type AssessmentLanguage = z.infer<typeof AssessmentLanguageSchema>;

/** Each language in its own words: whoever needs one can read its name. */
export const ASSESSMENT_LANGUAGE_NAMES: Record<AssessmentLanguage, string> = {
  en: 'English',
  es: 'Español',
  zh: '中文',
  hi: 'हिन्दी',
  pt: 'Português',
  fr: 'Français',
  de: 'Deutsch',
  ja: '日本語',
};

/**
 * What kind of skill a topic is, from the name of the profile group it sits in.
 * Only ever one of these fixed values leaves the app, never the group's name.
 */
export const SKILL_KINDS = ['technical', 'interpersonal', 'general'] as const;
export const SkillKindSchema = z.enum(SKILL_KINDS);
export type SkillKind = z.infer<typeof SkillKindSchema>;

const INTERPERSONAL_GROUP =
  /soft|interpersonal|people|leader|communicat|management|collaborat|competenc/i;
const TECHNICAL_GROUP =
  /tech|program|language|framework|librar|tool|software|cloud|devops|data|platform|stack|infra|engineer|develop|web|mobile|backend|frontend|security/i;

export function skillKind(group: string | undefined): SkillKind {
  if (!group) return 'general';
  if (INTERPERSONAL_GROUP.test(group)) return 'interpersonal';
  return TECHNICAL_GROUP.test(group) ? 'technical' : 'general';
}

export interface AssessmentBrief {
  context: string;
  question_types: readonly (
    'conceptual' | 'scenario' | 'applied' | 'troubleshooting'
  )[];
}

/**
 * How a kind of skill is tested. Fixed and byte-stable: it is part of what
 * identifies the provider's pool, so every account shares one pool per topic
 * and kind. Nothing about the candidate ever goes here.
 */
export const ASSESSMENT_BRIEFS: Record<SkillKind, AssessmentBrief> = {
  technical: {
    context:
      'A technology skill, as used day to day by a professional. Test working knowledge a technical screening would look for, not trivia.',
    question_types: ['conceptual', 'scenario', 'applied', 'troubleshooting'],
  },
  interpersonal: {
    context:
      'A workplace skill, as practised with colleagues, clients and teams. Test judgement in realistic situations, not definitions.',
    question_types: ['scenario', 'conceptual'],
  },
  general: {
    context:
      'A professional skill or body of knowledge, as used at work. Test what a job interview would look for.',
    question_types: ['conceptual', 'scenario', 'applied'],
  },
};

/**
 * Earlier questions mixed into a retake: two to four, so a new paper looks
 * natural. Worked out from the topic and attempt, never drawn at request time,
 * so a page reloaded mid-take gets the same paper.
 */
export function assessmentRevisit(key: string, attempt: number): number {
  return 2 + (parseInt(topicHash(`${key}:${attempt}`), 16) % 3);
}

/**
 * The key a topic is known by: case, accents and spacing folded, so
 * "TypeScript", "typescript " and "Typescript" are one topic.
 */
export function topicKey(label: string): string {
  return label
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** FNV-1a, 32 bits, hex: a short stable id with no runtime dependency. */
export function topicHash(key: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/* Symbols that carry meaning in a skill's name, spelled out so "C", "C++" and "C#" stay apart. */
const SLUG_SYMBOLS: Record<string, string> = {
  '+': ' plus ',
  '#': ' sharp ',
  '.': ' dot ',
  '&': ' and ',
  '@': ' at ',
};

/**
 * The topic's address segment: readable where the name allows ("c-plus-plus",
 * "node-dot-js"), a hash where it does not (a name in another script).
 */
export function topicSlug(key: string): string {
  const readable = key
    .replace(/[+#.&@]/g, (ch) => SLUG_SYMBOLS[ch] ?? ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return readable || `t-${topicHash(key)}`;
}

export interface AssessmentTopic {
  /** As the candidate wrote it, first spelling kept. */
  topic: string;
  key: string;
  slug: string;
  kind: SkillKind;
}

/**
 * The topics a career profile offers: every skill in its skills groups,
 * trimmed, without empties or sentences, one per key and per slug, in the
 * profile's order, at most {@link ASSESSMENT_MAX_TOPICS}.
 */
export function assessmentTopics(
  resume: Pick<ResumeObject, 'skills'> | null | undefined,
): AssessmentTopic[] {
  const topics: AssessmentTopic[] = [];
  const keys = new Set<string>();
  const slugs = new Set<string>();
  for (const group of resume?.skills ?? []) {
    for (const item of group.items ?? []) {
      const topic = item.replace(/\s+/g, ' ').trim();
      if (!topic || topic.length > ASSESSMENT_TOPIC_MAX_LENGTH) continue;
      const key = topicKey(topic);
      const slug = topicSlug(key);
      if (keys.has(key) || slugs.has(slug)) continue;
      keys.add(key);
      slugs.add(slug);
      topics.push({ topic, key, slug, kind: skillKind(group.category) });
      if (topics.length === ASSESSMENT_MAX_TOPICS) return topics;
    }
  }
  return topics;
}

/* --- Questions ------------------------------------------------------------ */

/**
 * How a question is answered. Each kind has one answer component in the app;
 * a kind the app has no component for is shown as unsupported and skipped.
 */
export const QUESTION_KINDS = ['single', 'multiple'] as const;
export const QuestionKindSchema = z.enum(QUESTION_KINDS);
export type QuestionKind = z.infer<typeof QuestionKindSchema>;

/** 1 easy, 2 medium, 3 hard. */
export const QuestionLevelSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);
export type QuestionLevel = z.infer<typeof QuestionLevelSchema>;

export const LEVEL_NAMES = ['easy', 'medium', 'hard'] as const;
export type LevelName = (typeof LEVEL_NAMES)[number];

/** A question as the candidate sees it: never its answer. */
export const AssessmentQuestionSchema = z.object({
  i: z.number().int().nonnegative(),
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)).min(2),
  kind: QuestionKindSchema,
  level: QuestionLevelSchema,
});
export type AssessmentQuestion = z.infer<typeof AssessmentQuestionSchema>;

export const AssessmentPaperSchema = z.object({
  id: z.string().min(1),
  topic: z.string().min(1),
  questions: z.array(AssessmentQuestionSchema).min(1),
  /** The language it is written in, when the provider says. */
  language: AssessmentLanguageSchema.optional(),
  /** Where the next paper on this topic starts, once this one is finished. */
  next_cursor: z.string().min(1).optional(),
});
export type AssessmentPaper = z.infer<typeof AssessmentPaperSchema>;

/** One answer: an option index, several for a multiple-choice question, or none. */
export const AssessmentAnswerSchema = z.union([
  z.number().int().nonnegative(),
  z.array(z.number().int().nonnegative()),
  z.null(),
]);
export type AssessmentAnswer = z.infer<typeof AssessmentAnswerSchema>;

/** What the provider says about each answer, revealed only after grading. */
export const AssessmentGradingSchema = z.object({
  score: z.number().int().nonnegative(),
  total: z.number().int().positive(),
  results: z.array(
    z.object({
      i: z.number().int().nonnegative(),
      correct: z.boolean(),
      answer: z.number().int().nonnegative(),
      explanation: z.string(),
    }),
  ),
});
export type AssessmentGrading = z.infer<typeof AssessmentGradingSchema>;

/* --- Scores --------------------------------------------------------------- */

export function percentOf(score: number, total: number): number {
  return total > 0 ? Math.round((score / total) * 100) : 0;
}

export const VERDICT_BANDS = [
  'excellent',
  'strong',
  'good',
  'practice',
] as const;
export type VerdictBand = (typeof VERDICT_BANDS)[number];

export function verdictBand(percent: number): VerdictBand {
  if (percent >= 85) return 'excellent';
  if (percent >= 70) return 'strong';
  if (percent >= 50) return 'good';
  return 'practice';
}

export const LevelScoreSchema = z.object({
  score: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
});
export const ByLevelSchema = z.object({
  easy: LevelScoreSchema,
  medium: LevelScoreSchema,
  hard: LevelScoreSchema,
});
export type ByLevel = z.infer<typeof ByLevelSchema>;

/** The score at each level, from the paper's levels and the grading's verdicts. */
export function scoreByLevel(
  questions: readonly Pick<AssessmentQuestion, 'i' | 'level'>[],
  results: readonly Pick<
    AssessmentGrading['results'][number],
    'i' | 'correct'
  >[],
): ByLevel {
  const correct = new Map(results.map((r) => [r.i, r.correct]));
  const by: ByLevel = {
    easy: { score: 0, total: 0 },
    medium: { score: 0, total: 0 },
    hard: { score: 0, total: 0 },
  };
  for (const q of questions) {
    const level = by[LEVEL_NAMES[q.level - 1]];
    level.total += 1;
    if (correct.get(q.i)) level.score += 1;
  }
  return by;
}

/** Four hours: past this a timer was left running, not a test being taken. */
export const ASSESSMENT_MAX_DURATION_S = 4 * 3600;

export const ScoreSchema = z.object({
  score: z.number().int().nonnegative(),
  total: z.number().int().positive(),
  percent: z.number().int().min(0).max(100),
  taken_at: z.string().min(1),
  duration_s: z.number().int().min(0).max(ASSESSMENT_MAX_DURATION_S),
});
export type Score = z.infer<typeof ScoreSchema>;

/**
 * One account's record of one topic: scores, never answers, questions or the
 * assessment they came from. `cursors` is how far through the topic's questions
 * the account has come, per language: positions only, and what a retake starts
 * from.
 *
 * @pii a score is personal data about performance. Kept until the owner
 * deletes the topic's result or the account; public only when `public`.
 */
export const AssessmentResultSchema = z.object({
  owner_id: z.string().min(1),
  topic_key: z.string().min(1),
  topic: z.string().min(1),
  attempts: z.number().int().positive(),
  best: ScoreSchema,
  latest: ScoreSchema.extend({ attempt_id: z.string().min(1) }),
  public: z.boolean(),
  updated_at: z.string().min(1),
  cursors: z.record(z.string(), z.string().min(1)).optional(),
});
export type AssessmentResult = z.infer<typeof AssessmentResultSchema>;

/**
 * The record after an attempt. Idempotent: the attempt the record already
 * holds as its latest changes nothing, so a grade sent twice counts once.
 */
export function applyAttempt(
  current: AssessmentResult | null,
  attempt: {
    owner_id: string;
    topic_key: string;
    topic: string;
    attempt_id: string;
    score: Score;
    /** Where the paper left the account, in the paper's language. */
    position?: { language: AssessmentLanguage; cursor: string } | undefined;
  },
): AssessmentResult {
  if (current?.latest.attempt_id === attempt.attempt_id) return current;
  const { score } = attempt;
  const { position } = attempt;
  const cursors = position
    ? { ...current?.cursors, [position.language]: position.cursor }
    : current?.cursors;
  const best =
    current && current.best.percent >= score.percent ? current.best : score;
  return {
    owner_id: attempt.owner_id,
    topic_key: attempt.topic_key,
    topic: attempt.topic,
    attempts: (current?.attempts ?? 0) + 1,
    best,
    latest: { ...score, attempt_id: attempt.attempt_id },
    public: current?.public ?? false,
    updated_at: score.taken_at,
    ...(cursors && { cursors }),
  };
}

/* --- HTTP contract -------------------------------------------------------- */

/** A topic's record as its owner sees it. */
export const AssessmentResultViewSchema = AssessmentResultSchema.omit({
  owner_id: true,
  topic_key: true,
  cursors: true,
});
export type AssessmentResultView = z.infer<typeof AssessmentResultViewSchema>;

export function toAssessmentResultView(
  result: AssessmentResult,
): AssessmentResultView {
  return {
    topic: result.topic,
    attempts: result.attempts,
    best: result.best,
    latest: result.latest,
    public: result.public,
    updated_at: result.updated_at,
  };
}

export const AssessmentTopicViewSchema = z.object({
  topic: z.string(),
  slug: z.string(),
  kind: SkillKindSchema,
  /** False for a topic with a result whose skill left the profile. */
  in_profile: z.boolean(),
  result: AssessmentResultViewSchema.nullable(),
});
export type AssessmentTopicView = z.infer<typeof AssessmentTopicViewSchema>;

export const AssessmentListSchema = z.object({
  has_profile: z.boolean(),
  topics: z.array(AssessmentTopicViewSchema),
});
export type AssessmentList = z.infer<typeof AssessmentListSchema>;

/**
 * Every topic the owner can take: the profile's, then any with a result whose
 * skill has since left the profile — a score earned is not lost with a skill.
 */
export function listAssessmentTopics(
  profileTopics: readonly AssessmentTopic[],
  results: readonly AssessmentResult[],
): AssessmentTopicView[] {
  const byKey = new Map(results.map((r) => [r.topic_key, r]));
  const listed = profileTopics.map((t) => {
    const result = byKey.get(t.key);
    byKey.delete(t.key);
    return {
      topic: t.topic,
      slug: t.slug,
      kind: t.kind,
      in_profile: true,
      result: result ? toAssessmentResultView(result) : null,
    };
  });
  const slugs = new Set(listed.map((t) => t.slug));
  for (const r of byKey.values()) {
    const slug = topicSlug(r.topic_key);
    if (slugs.has(slug)) continue;
    slugs.add(slug);
    listed.push({
      topic: r.topic,
      slug,
      kind: 'general',
      in_profile: false,
      result: toAssessmentResultView(r),
    });
  }
  return listed;
}

export const PrepareAssessmentRequestSchema = z.object({
  slug: z.string().min(1).max(200),
  language: AssessmentLanguageSchema.default('en'),
  /** The job a previous `pending` answer named. */
  job_id: z.string().min(1).max(200).optional(),
});

export const PrepareAssessmentResponseSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('ready'),
    topic: z.string(),
    paper: AssessmentPaperSchema,
    result: AssessmentResultViewSchema.nullable(),
  }),
  z.object({
    status: z.literal('pending'),
    topic: z.string(),
    job_id: z.string(),
    retry_after_s: z.number().int().positive(),
    result: AssessmentResultViewSchema.nullable(),
  }),
]);
export type PrepareAssessmentResponse = z.infer<
  typeof PrepareAssessmentResponseSchema
>;

export const GradeAssessmentRequestSchema = z.object({
  slug: z.string().min(1).max(200),
  assessment_id: z.string().min(1).max(200),
  attempt_id: z.string().uuid(),
  answers: z.array(AssessmentAnswerSchema).min(1).max(100),
  duration_s: z.number().int().min(0),
});
export type GradeAssessmentRequest = z.infer<
  typeof GradeAssessmentRequestSchema
>;

export const AssessmentReviewItemSchema = z.object({
  i: z.number().int().nonnegative(),
  correct: z.boolean(),
  chosen: AssessmentAnswerSchema,
  answer: z.number().int().nonnegative(),
  explanation: z.string(),
});
export type AssessmentReviewItem = z.infer<typeof AssessmentReviewItemSchema>;

export const GradeAssessmentResponseSchema = z.object({
  score: z.number().int().nonnegative(),
  total: z.number().int().positive(),
  percent: z.number().int().min(0).max(100),
  band: z.enum(VERDICT_BANDS),
  by_level: ByLevelSchema,
  duration_s: z.number().int().nonnegative(),
  review: z.array(AssessmentReviewItemSchema),
  result: AssessmentResultViewSchema,
});
export type GradeAssessmentResponse = z.infer<
  typeof GradeAssessmentResponseSchema
>;

export const AssessmentVisibilityRequestSchema = z.object({
  public: z.boolean(),
});

/** A published score, as a stranger with a resume link reads it. */
export const PublishedScoreSchema = z.object({
  topic: z.string(),
  percent: z.number().int().min(0).max(100),
  taken_at: z.string(),
});
export type PublishedScore = z.infer<typeof PublishedScoreSchema>;

export function toPublishedScores(
  results: readonly AssessmentResult[],
): PublishedScore[] {
  return results
    .filter((r) => r.public)
    .map((r) => ({
      topic: r.topic,
      percent: r.best.percent,
      taken_at: r.best.taken_at,
    }))
    .sort((a, b) => b.percent - a.percent || a.topic.localeCompare(b.topic))
    .slice(0, PUBLISHED_SCORES_MAX);
}
