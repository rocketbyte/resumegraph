import { z } from 'zod';
import { BULLET_BUDGET, JARGON_PHRASES } from './resume-quality.js';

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
      'Write the summary in two to four sentences (35-60 words): (1) who the candidate is professionally and in what setting, with years of experience only when the resume states them; (2) the two or three strongest proofs for this role\'s must-haves, and any licence it requires; (3) for a change of field, what carries over. Say it in fresh words: a reader finds the bullets just below, so never copy one. No first person, no "seeking", no list of soft skills without evidence.',
    rationale:
      'The summary is the first thing read; a structured, specific one tells the recruiter in seconds why this person fits this job.',
  },
  {
    id: 'strengths-only',
    dimension: 'content-sections',
    statement:
      'State what the candidate did, never what they lack: no missing skill, no area to improve, no "without direct reports", no note of who checked or approved the work. Leave the limit out and keep the claim at its true size: someone who trains two colleagues "trains two colleagues", and does not "manage" them.',
    rationale:
      'A resume has seconds to show a fit; a limit the reader did not ask about spends them on a reason to say no.',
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
    id: 'plain-language',
    dimension: 'length-language',
    statement:
      'Write like a person, not a brochure: plain words, one idea per bullet, short sentences. Use a technical term only where the posting uses it or the field requires it, and spell out an acronym once.',
    rationale:
      'Recruiters and hiring managers skim; jargon slows them down and reads as generated.',
  },
  {
    id: 'bullet-budget',
    dimension: 'length-language',
    statement: `Give each role only the bullets it earns, at most: ${BULLET_BUDGET.mostRecent} for the current or most recent role, ${BULLET_BUDGET.second} for the one before, ${BULLET_BUDGET.recent} for other roles in the last ${BULLET_BUDGET.olderAfterYears} years, and ${BULLET_BUDGET.older} for roles that ended earlier. Never pad to reach a number.`,
    rationale:
      'Space follows relevance and recency; an old role with six bullets pushes the evidence that matters off the first page.',
  },
  {
    id: 'cut-irrelevant',
    dimension: 'length-language',
    statement:
      'Merge bullets that say the same thing and cut bullets that do not support the target role once the role has enough relevant ones. Keep a less relevant bullet only when it shows scope or results no other bullet shows. Keep every role, its employer, title and dates.',
    rationale:
      'Every line competes for a six-second read; removing roles would open gaps a recruiter asks about.',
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
      'Do not stuff keywords. Keep skills a flat list grouped by type, with no rating bars or years-per-skill. List each skill once, as a skill and not a phrase of the posting, and a certification only under certifications.',
    rationale:
      'Stuffing and skill ratings read as padding and are ignored or penalized by reviewers.',
  },
  {
    id: 'keyword-placement',
    dimension: 'skills-keywords',
    statement:
      'Put each must-have keyword where it is proven: in a bullet under the role where it happened, and in the skills list. The summary carries the two or three that matter most. Never list a keyword the resume or the answers do not support.',
    rationale:
      'A keyword backed by a bullet passes both the ATS filter and the human who reads the bullet.',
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
      'Write each bullet as action verb + what you did + tool + outcome, quantified where the candidate gave a number (scope, %, latency, users, revenue). Avoid "responsible for".',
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
    id: 'sourced-figures',
    dimension: 'impact-quantification',
    statement:
      'Use only figures the resume or the candidate stated, exactly as stated; never round, derive or estimate one. Where there is no figure, show scope or the result in words.',
    rationale:
      'An invented or derived number is the easiest claim to disprove in an interview.',
  },
  {
    id: 'no-ai-slop-verbs',
    dimension: 'impact-quantification',
    statement: `Avoid phrases that read as inflated or generated, such as ${JARGON_PHRASES.map((p) => `"${p}"`).join(', ')}. Say what was done instead.`,
    rationale:
      'These phrases read as generated or inflated and erode credibility.',
  },
  // --- recruiter attractiveness ---
  {
    id: 'six-second-scan',
    dimension: 'recruiter-attractiveness',
    statement:
      'Make the top third prove the fit for the target title. The headline is the title the candidate holds or last held, exactly as the resume states it, then the two or three proven strengths this job asks for; never the posting’s title unless the candidate held it. When the job is in another field, name the move after the title: "Science Teacher moving into Customer Education".',
    rationale:
      'Recruiters triage in about six seconds; the top of the page decides the first cut.',
  },
  {
    id: 'front-load-relevance',
    dimension: 'recruiter-attractiveness',
    statement:
      'Within each role, order bullets by relevance to the posting: the strongest proof of a must-have first, background last. Keep the layout consistent and skimmable.',
    rationale:
      'Relevance ordering and visual consistency keep the reviewer moving toward "yes".',
  },
  {
    id: 'field-expertise',
    dimension: 'recruiter-attractiveness',
    statement:
      "Write as an expert in the target field: describe results in the measures that field judges people by (for example close time and audit findings in accounting, quota attainment in sales, latency and uptime in engineering) and use its own vocabulary where the candidate's experience supports it.",
    rationale:
      'A recruiter in the field recognises its measures instantly; generic wording hides relevant experience.',
  },
];

export const KNOWLEDGE_BASE: KnowledgeBase = KnowledgeBaseSchema.parse({
  version: '2026.5',
  rules: RULES,
});
