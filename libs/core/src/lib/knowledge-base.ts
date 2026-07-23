import { z } from 'zod';

/** The seven fixed dimensions of the resume knowledge base. */
export const RESUME_KB_DIMENSIONS = [
  'content-sections',
  'format-ats',
  'dates-tense-voice',
  'length-language',
  'skills-keywords',
  'impact-quantification',
  'recruiter-attractiveness',
] as const;

export const DimensionSchema = z.enum(RESUME_KB_DIMENSIONS);
export type Dimension = z.infer<typeof DimensionSchema>;

/** One documented, addressable rule with the rationale a recruiter/ATS expects. */
export const RuleSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case'),
  dimension: DimensionSchema,
  statement: z.string().min(1),
  rationale: z.string().min(1),
});
export type Rule = z.infer<typeof RuleSchema>;

/** Which of the seven dimensions have no rule in `kb` (empty = fully covered). */
export function missingDimensions(rules: readonly Rule[]): Dimension[] {
  const present = new Set(rules.map((r) => r.dimension));
  return RESUME_KB_DIMENSIONS.filter((d) => !present.has(d));
}

export const KnowledgeBaseSchema = z
  .object({
    version: z.string().min(1),
    rules: z.array(RuleSchema).min(1),
  })
  .refine((kb) => new Set(kb.rules.map((r) => r.id)).size === kb.rules.length, {
    error: 'rule ids must be unique',
    path: ['rules'],
  })
  .refine((kb) => missingDimensions(kb.rules).length === 0, {
    error: 'every one of the seven dimensions must have at least one rule',
    path: ['rules'],
  });
export type KnowledgeBase = z.infer<typeof KnowledgeBaseSchema>;

/**
 * The canonical 2026 resume/recruiter/ATS rulebook. Framework-free data; no I/O.
 * Edit this to evolve the standards, then bump `version`. The injected `GUIDE`
 * prompt digest is rendered from here (see `build-guide.ts`) — one authority.
 */
const RULES: readonly Rule[] = [
  // --- content & sections ---
  {
    id: 'sections-order',
    dimension: 'content-sections',
    statement:
      'Include, in order: contact, an optional headline/summary, a grouped skills list, reverse-chronological experience, education, then certifications. Omit objectives, photos, personal data, and "references on request".',
    rationale:
      'Recruiters scan for a known layout; unexpected or padding sections cost attention and can confuse ATS parsers.',
  },
  {
    id: 'summary-tailored',
    dimension: 'content-sections',
    statement:
      'Keep the summary to 2-3 lines that state the target title and the strongest relevant evidence for it.',
    rationale:
      'The summary is prime real estate; a generic one wastes the recruiter’s first read.',
  },
  // --- format & ATS safety ---
  {
    id: 'single-column-ats',
    dimension: 'format-ats',
    statement:
      'Use a single column with standard section headers; no tables, text boxes, graphics, icons, or content in headers/footers.',
    rationale:
      'Multi-column and non-text elements are misread or dropped by ATS parsers and hurt the plain-text extraction recruiters see.',
  },
  {
    id: 'standard-headings',
    dimension: 'format-ats',
    statement:
      'Name sections with conventional headings ("Experience", "Skills", "Education") rather than creative labels.',
    rationale:
      'ATS keys off standard headings to segment the resume; creative labels break that segmentation.',
  },
  // --- dates, tense & voice ---
  {
    id: 'reverse-chronological',
    dimension: 'dates-tense-voice',
    statement: 'List experience and education in reverse chronological order.',
    rationale:
      'Recruiters expect the most recent, most relevant role first within a six-second scan.',
  },
  {
    id: 'date-format',
    dimension: 'dates-tense-voice',
    statement:
      'Show dates as YYYY-MM and use "Present" for the current role; keep the format consistent.',
    rationale:
      'A single unambiguous date format parses cleanly and reads consistently.',
  },
  {
    id: 'tense-by-role',
    dimension: 'dates-tense-voice',
    statement:
      'Write past roles in past tense and the current role in present tense.',
    rationale:
      'Correct tense signals which role is current and reads as carefully written.',
  },
  {
    id: 'no-first-person',
    dimension: 'dates-tense-voice',
    statement:
      'Use no first-person pronouns; start bullets with a strong action verb.',
    rationale:
      'Resume convention omits "I/my"; verb-first bullets are denser and skimmable.',
  },
  // --- length & language ---
  {
    id: 'length-by-seniority',
    dimension: 'length-language',
    statement:
      'One page under ten years of experience; two pages beyond. Cut anything that does not support the target role.',
    rationale:
      'Length signals judgment; over-long resumes bury the relevant evidence.',
  },
  {
    id: 'language-consistent',
    dimension: 'length-language',
    statement:
      'Write in concise, consistent professional English (or the posting’s language); avoid clichés and filler.',
    rationale:
      'Clarity and consistency read as competence; filler dilutes the signal.',
  },
  // --- skills & keywords ---
  {
    id: 'exact-keyword-verbatim',
    dimension: 'skills-keywords',
    statement:
      'Use the posting’s exact ATS keyword surface form verbatim, plus its expansion once, e.g. "K8s (Kubernetes)".',
    rationale:
      'Recruiters still keyword-filter on exact strings; the expansion covers both the acronym and the full term.',
  },
  {
    id: 'no-keyword-stuffing',
    dimension: 'skills-keywords',
    statement:
      'Do not stuff keywords. Keep skills a flat list grouped by type, with no rating bars or years-per-skill.',
    rationale:
      'Stuffing and skill ratings read as padding and are ignored or penalized by reviewers.',
  },
  {
    id: 'skills-grounded',
    dimension: 'skills-keywords',
    statement:
      'List only skills and claims grounded in real experience from the source resume or the candidate’s answers. Never invent an employer, title, date, degree, or metric.',
    rationale:
      'Fabrication is the product’s cardinal failure; unsupported claims collapse in interviews and reference checks.',
  },
  // --- impact & quantification ---
  {
    id: 'quantified-bullets',
    dimension: 'impact-quantification',
    statement:
      'Write each bullet as action verb + what you did + tool + quantified outcome (scope, %, latency, users, revenue). Avoid "responsible for".',
    rationale:
      'Quantified outcomes are the strongest evidence of impact and let a recruiter compare candidates.',
  },
  {
    id: 'scope-over-adjectives',
    dimension: 'impact-quantification',
    statement:
      'Show seniority through scope (team size, users, $, latency, uptime), not adjectives.',
    rationale:
      'Concrete scope is verifiable and persuasive where "senior/expert" is not.',
  },
  {
    id: 'no-ai-slop-verbs',
    dimension: 'impact-quantification',
    statement:
      'Avoid AI-slop tells such as "leveraged", "spearheaded", "cutting-edge", and "passionate about".',
    rationale:
      'These phrases read as generated or inflated and erode credibility.',
  },
  // --- recruiter attractiveness ---
  {
    id: 'six-second-scan',
    dimension: 'recruiter-attractiveness',
    statement:
      'Make the top third prove the target title; the headline mirrors the job title.',
    rationale:
      'Recruiters triage in about six seconds; the top of the page decides the first cut.',
  },
  {
    id: 'front-load-relevance',
    dimension: 'recruiter-attractiveness',
    statement:
      'Front-load the most role-relevant experience and bullets; keep the layout consistent and skimmable.',
    rationale:
      'Relevance ordering and visual consistency keep the reviewer moving toward "yes".',
  },
];

export const KNOWLEDGE_BASE: KnowledgeBase = KnowledgeBaseSchema.parse({
  version: '2026.1',
  rules: RULES,
});
