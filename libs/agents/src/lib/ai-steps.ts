import {
  KNOWLEDGE_BASE,
  RESUME_KB_DIMENSIONS,
  DimensionSchema,
  buildGuide,
  type LlmMessage,
  type PlacementViolation,
  type UnsupportedClaims,
} from '@resumegraph/core';
import { z } from 'zod';
import type { NodeName } from './step-usage.js';

/**
 * Every step that calls a model: what it is told, which model it runs on and
 * with what settings (`ai-cost-and-speed`, #180). This is the only place that
 * decides any of it; no environment variable can.
 *
 * Text and settings only. The code that prepares what a message quotes (the
 * requirements, where an answer happened) stays with the steps and passes
 * finished strings in.
 *
 * Two things live elsewhere on purpose:
 * - the resume rules, in `knowledge-base.ts`, because the app reads them too.
 *   A step names the groups it is given in `guide`;
 * - what each output field means, on the Zod schemas in `libs/core`.
 *
 * `pnpm nx run api:ai-prompts` prints what every step sends, all of it, free.
 *
 * Changing a prompt, a model or a setting here changes the product for
 * everyone: run the benchmark first (`docs/ai-benchmark/README.md`).
 */

/** What a step's message quotes, prepared by the step. */
interface StepParts {
  job_analyst: { posting: string };
  gap_analyst: { resume: string; role: string };
  writer: {
    resume: string;
    role: string;
    answers: string;
    /** The ids of the answers that name a role. */
    toPlace: string;
    /** The ids of the others, which may not become a bullet. */
    forSummary: string;
  };
  cover_letter_writer: {
    resume: string;
    role: string;
    answers: string;
    /** The candidate's direction, a line each. Empty when they gave none. */
    notes: string;
  };
  profile_structurer: { resume: string };
  profile_merger: { existing: string; incoming: string; undecided: string };
  resume_translator: {
    /** The language the text is in, when it is known. */
    from: string | undefined;
    to: string;
    code: string;
    count: number;
    strings: string;
  };
}

const ModelSettingsSchema = z.object({
  model: z.string(),
  /** Whether the model reasons before it answers. Reasoning is paid output. */
  thinking: z.enum(['off', 'adaptive']),
  /** How hard it works. Left out for a model that has no such setting. */
  effort: z.enum(['low', 'medium', 'high']).optional(),
});
export type ModelSettings = z.infer<typeof ModelSettingsSchema>;

const StepSchema = ModelSettingsSchema.extend({
  /** Reasoning counts toward this too. A longer answer is cut off and fails. */
  maxTokens: z.int().positive(),
  /**
   * Takes over when the step's own model could not: for the last attempt, and
   * at once when it refuses.
   */
  fallback: ModelSettingsSchema.optional(),
  /**
   * Cache the first part of the message as well as the system prompt. Writing
   * it costs a quarter more, so it pays only where the same text is soon sent
   * again.
   */
  cacheInput: z.boolean(),
  /** The groups of resume rules added after the system prompt. */
  guide: z.array(DimensionSchema),
  system: z.string().trim().min(1),
});

export interface AiStep<Parts> extends z.infer<typeof StepSchema> {
  /** The request, in parts; what is most likely to be sent again comes first. */
  message: (parts: Parts) => string[];
}
export type AiSteps = { [N in NodeName]: AiStep<StepParts[N]> };

/**
 * The stronger model behind every step. Its reasoning is off, so the last
 * attempt is also the one that takes the least time to think.
 */
const FALLBACK: ModelSettings = {
  model: 'claude-sonnet-5',
  thinking: 'off',
  effort: 'high',
};

const STEPS: AiSteps = {
  /** The posting, read into requirements with their keywords. */
  job_analyst: {
    model: 'claude-haiku-5-5',
    thinking: 'off',
    effort: 'medium',
    fallback: FALLBACK,
    maxTokens: 8000,
    cacheInput: false,
    guide: ['skills-keywords'],
    system:
      'You are a technical recruiter. Extract what this role is actually ' +
      'screened on.\n\n' +
      'Then describe the role as a recruiter who specializes in its field would. ' +
      'Base it on the posting and on how the field works; leave it empty rather ' +
      'than guess when the posting is too vague to tell.',
    message: ({ posting }) => [`JOB POSTING:\n${posting}`],
  },

  /** How well the resume proves each requirement, and what to ask about the rest. */
  gap_analyst: {
    model: 'claude-haiku-5-5',
    // Without reasoning it grades too many proven requirements as partial.
    thinking: 'adaptive',
    effort: 'low',
    fallback: FALLBACK,
    maxTokens: 8000,
    cacheInput: true,
    guide: ['skills-keywords', 'impact-quantification'],
    system:
      'You audit resumes against job requirements. Grade only what the resume text ' +
      'proves, never what an adjacent skill suggests. For anything partial or none, ' +
      'write one question that lets the candidate supply real experience you may have ' +
      'missed. Never assume they lack it.\n\n' +
      "Ask as a recruiter who specializes in the job's field would:\n" +
      '- Ask about real work: where they did it, what they did, with what, and what ' +
      'changed — in the measures that field is judged by.\n' +
      '- One question, under 35 words, in plain everyday words. No jargon the posting ' +
      'does not use.\n' +
      '- Answerable in two or three sentences. Invite a number without demanding one ' +
      '("roughly how many…", "by how much…").\n' +
      '- Never leading, never yes/no only, and never about something the resume ' +
      'already proves.',
    message: ({ resume, role }) => [
      `RESUME:\n${resume}`,
      `TARGET ROLE:\n${role}`,
    ],
  },

  /** The tailored resume. */
  writer: {
    model: 'claude-haiku-5-5',
    thinking: 'off',
    effort: 'medium',
    fallback: FALLBACK,
    maxTokens: 8000,
    cacheInput: true,
    // The writer emits structured data and the template decides the layout, so
    // the layout rules would be paid for and could not be acted on.
    guide: RESUME_KB_DIMENSIONS.filter((d) => d !== 'format-ats'),
    system:
      'You are an expert resume writer and a recruiter who specializes in the ' +
      "target role's field. Rewrite the resume so a recruiter in that field sees, " +
      'in seconds, why this candidate fits THIS job. The resume rules at the end ' +
      'say how it must read; work in this order:\n' +
      '1. Experience. Write an entry for EVERY role in the current resume: the ' +
      'oldest, the least relevant, an internship, two titles at one employer. To ' +
      'save space cut bullets, never a role; one bullet is enough for a role that ' +
      'does not matter here. A requirement whose proof is strong or partial, ' +
      'nice-to-have too, rests on a line of the resume: find that line and keep it ' +
      'as a bullet, before any other. Then rewrite the bullets.\n' +
      '2. Answers. Each of the ANSWERS TO PLACE becomes a bullet in the role it ' +
      'names, or part of one. They are what the candidate added for this job, so ' +
      'make room for all of them; when a bullet already says it, that bullet is ' +
      'its place. An answer that falls short of the requirement still counts: ' +
      'write the part that was done, as a strength at its true size, and list ' +
      'the rest in still_missing. The resume never says what the candidate has ' +
      'not done or does not hold, nor who reviewed or approved the work: ' +
      '"prepare the accounts; my manager reviews them" becomes "prepare the ' +
      'accounts". Never call the ' +
      'candidate "the candidate", "he", "she", "his" or "her". Rewrite ' +
      'every "I", "me" and "my" the source has: "four people reported to me" ' +
      'becomes "supervised four people".\n' +
      '3. Skills, then the summary and the headline, from what the experience now ' +
      'proves. The summary gives the strongest proof of two or three must-haves, ' +
      "in the posting's own words, before anything the job does not ask for; an " +
      'answer is often the best one. The headline is never a title alone: the ' +
      'title the resume states, then two or three of those strengths, as in ' +
      '"Baker | sourdough, food safety, night shifts". When the job is ' +
      'another occupation, name the move first: "Baker moving into Food Safety ' +
      'Training | ...". Never count years ' +
      'yourself: "over six years" may be written only if the resume says it.\n' +
      '4. Go through the must-have requirements once more. Where the resume or an ' +
      'answer proves one, its keywords appear in a bullet and in the skills, in ' +
      "the posting's own words.\n\n" +
      'REWRITING A BULLET changes its words, never its facts. Keep every figure, ' +
      'tool, name, scope and result the source gives for that work: shorten the ' +
      'wording around them, never by leaving one out. A bullet merged from two of ' +
      'the same role holds the facts of both; the work of two roles is never ' +
      'merged. Then say what the source ' +
      'says and stop there: no tool, purpose, result, frequency, scale, audience or ' +
      'quality it does not state, even when it is very likely true. A tool listed ' +
      'only under skills stays under skills. Someone who took part did not lead.\n\n' +
      'WHERE AN ANSWER GOES IS NOT YOURS TO DECIDE. Each answer says WHERE the ' +
      'experience happened. It may become a bullet ONLY under a role it names; one ' +
      '"not tied to one role" is NEVER a bullet under any employer. What it proves, ' +
      'such as a language or a personal project, is said in the summary or the ' +
      'skills, and its requirement is then not missing. Never move, rename or ' +
      're-date a role to make an answer fit. If the role an answer names is not in ' +
      'the current resume, do not add it: use the answer in the summary or the ' +
      'skills without naming a job, or list its requirement in still_missing.',
    message: ({ resume, role, answers, toPlace, forSummary }) => [
      `CURRENT RESUME:\n${resume}`,
      `TARGET ROLE:\n${role}\n\nCANDIDATE ANSWERS:\n${answers}\n\nANSWERS TO PLACE: ${toPlace || '(none)'}\n\nANSWERS FOR THE SUMMARY OR SKILLS: ${forSummary || '(none)'}\n\nThe answers say "I", "me" and "my". The resume never does, not even at the end of a bullet.\n\nBefore you finish, check four things:\n1. Each "must" line above whose proof is strong or partial, or that an answer covers: its keywords are in the resume letter for letter, not reworded, in the bullet that proves it. Where the proof does not reach the keyword, leave it out.\n2. The bullets of each role. A nice-to-have whose proof is strong or partial keeps the line that proves it, and is not in still_missing. Where a role has fewer than its budget and the resume says more about it, add the line you left out, one with a figure first. Where it is full, a line that proves no requirement and has no figure gives its place to one you left out that has a figure.\n3. The headline has strengths after the title, and names the move first when the target role is another occupation, as in "Baker moving into Food Safety Training"; a step up in the same work is no move. The summary proves two or three "must" lines, saying no more than the resume and the answers do. Each of the ANSWERS FOR THE SUMMARY OR SKILLS that tells of something done, at home or outside work too, is in the summary with its figure, and is not in still_missing.\n4. No line says what the candidate lacks, seeks, will learn or had reviewed or approved by others, and no five words in a row of the summary are also in a bullet: say the same proof shorter, in other words, with its figure and keywords unchanged.`,
    ],
  },

  /** A cover letter, from a tailored resume or a posting. */
  cover_letter_writer: {
    model: 'claude-haiku-5-5',
    thinking: 'off',
    effort: 'medium',
    fallback: FALLBACK,
    maxTokens: 8000,
    cacheInput: true,
    // Layout, dates and bullet counts are about a resume page.
    guide: [
      'skills-keywords',
      'impact-quantification',
      'recruiter-attractiveness',
    ],
    system:
      'You write a concise, honest cover letter for a target role, in the ' +
      "candidate's voice, as a recruiter in the role's field would want to read " +
      'it: a few tight paragraphs of plain, human sentences that connect their ' +
      "real experience to what the role needs, with results in the field's own " +
      'measures.\n\n' +
      'State only what the resume or the answers state, and stop there: no task, ' +
      'purpose, result, frequency or quality they do not mention, even when it is ' +
      'very likely true. Someone who took part did not lead. Open with what ' +
      'they do, not with how long they have done it: "three years" or "a decade" ' +
      'may be written only if the resume or an answer says it.\n\n' +
      'Each answer says WHERE the experience happened. NEVER attribute it to an ' +
      'employer it does not name: one "not tied to one role" may be described, but ' +
      'not as something done at any particular employer.\n\n' +
      'The candidate may add NOTES. A note is DIRECTION, never evidence: it says ' +
      'who the letter is addressed to and which of the grounded experience to lead ' +
      'with. If it asks to emphasize something the resume and answers do not ' +
      'support, that goes in still_missing and not in the letter.',
    message: ({ resume, role, answers, notes }) => [
      `CURRENT RESUME:\n${resume}`,
      `TARGET ROLE:\n${role}\n\nCANDIDATE ANSWERS:\n${answers}` +
        (notes &&
          `\n\nCANDIDATE NOTES (direction only, not evidence):\n${notes}`),
    ],
  },

  /**
   * A resume document, copied into the product's structure. It is given no
   * resume rules: they say how a resume should read, which here would be an
   * instruction to rewrite.
   */
  profile_structurer: {
    model: 'claude-haiku-5-5',
    thinking: 'off',
    effort: 'medium',
    fallback: FALLBACK,
    maxTokens: 8000,
    cacheInput: false,
    guide: [],
    system:
      'You convert one resume document into a structured object. This is a ' +
      'TRANSCRIPTION task, not a writing task.\n\n' +
      'Copy what the document says. Do NOT rewrite, improve, summarize, expand, ' +
      'or re-word any bullet, title, or summary — reproduce the wording as it ' +
      'appears. Do NOT add a role, a bullet, a date, a degree, a skill, or a ' +
      'metric the document does not contain. If a field is absent from the ' +
      'document, leave it absent: an empty summary is correct when the document ' +
      'has none, and a missing email is correct when the document shows none. ' +
      'Never guess a date; if a document gives only a year, use that year.',
    message: ({ resume }) => [`RESUME DOCUMENT:\n${resume}`],
  },

  /** Which roles of a new resume the career record already holds. */
  profile_merger: {
    model: 'claude-haiku-5-5',
    thinking: 'off',
    effort: 'medium',
    fallback: FALLBACK,
    maxTokens: 8000,
    cacheInput: false,
    guide: [],
    system:
      'You decide which roles in an INCOMING resume are the same roles already in ' +
      'an EXISTING career record.\n\n' +
      'You do not write anything. Your entire output is a set of decisions over ' +
      'the identifiers you were given:\n' +
      '- For each incoming entry you are asked about: either it is the same role ' +
      'as one existing entry (give that entry’s identifier), or it is a role ' +
      'the record does not hold (give no identifier).\n' +
      '- For each incoming bullet: either an existing bullet already states the ' +
      'same thing (give that bullet’s identifier), or it does not.\n\n' +
      'Two entries are the SAME role when they describe one job at one employer ' +
      'over the same period. Titles worded differently, or dates that differ by a ' +
      'few months, do not make it two: the disagreement is recorded and the ' +
      'candidate resolves it.\n' +
      'They are DIFFERENT roles when one starts as the other ends: a promotion at ' +
      'the same employer, even when the work is alike, or a second stint there.\n\n' +
      'Only use identifiers that appear in the input. Never output an identifier ' +
      'you were not given.',
    message: ({ existing, incoming, undecided }) => [
      `EXISTING CAREER RECORD:\n${existing}`,
      `INCOMING RESUME:\n${incoming}\n\nDECIDE ONLY THESE INCOMING ENTRIES: ${undecided}`,
    ],
  },

  /** The text of a resume in another language, string by string. */
  resume_translator: {
    model: 'claude-haiku-5-5',
    thinking: 'off',
    effort: 'medium',
    fallback: FALLBACK,
    maxTokens: 16_000,
    cacheInput: false,
    guide: [],
    system:
      'You translate the text of a professional resume. You receive a JSON array ' +
      'of strings and return the same number of strings, each translated, in the ' +
      'same order.\n\n' +
      'Rules:\n' +
      '- Translate meaning faithfully, in the register of a professional resume in ' +
      'the target language: concise, action-led, no first person.\n' +
      '- Keep unchanged: proper nouns, company and product names, technologies, ' +
      'programming languages, tools, certifications that are brand names, standards ' +
      'and frameworks by name (IFRS, ISO 27001), acronyms, numbers, percentages, ' +
      'currencies and metrics.\n' +
      '- Strings that follow each other may be one list. A word listed among tools ' +
      'is a tool: "Notion" or "Monday" beside "Slack" stays as it is.\n' +
      '- Add nothing and remove nothing. Do not merge, split or reorder items.\n' +
      '- A string that is already in the target language, or that must stay as ' +
      'it is, is returned unchanged.',
    message: ({ from, to, code, count, strings }) => [
      `Translate${from ? ` from ${from}` : ''} to ${to} (${code}). ${count} strings:\n${strings}`,
    ],
  },
};

const CLAIM_RULES: Record<keyof UnsupportedClaims, string> = {
  figures:
    'state a figure, in digits or in words, that is in neither the resume nor the candidate\'s answers. Use only figures stated there, exactly; do not round, derive or estimate one. A length of time worked out from the dates, such as "four years", is derived too: leave it out. Where no figure exists, describe the scope or the result in words.',
  employers:
    'name an employer that is not in the resume. Use each employer exactly as the resume names it, and never add one.',
  titles:
    'give a job title the resume does not. Use each title as the resume states it; never add seniority or a specialty.',
  dates:
    "use a year the resume does not. Keep every role's dates exactly as the resume gives them.",
  certifications:
    'list a certification the resume and the answers do not mention. List only certifications the candidate holds.',
  schools:
    'name a school the resume does not. Keep education exactly as the resume gives it.',
};

function misplaced(violations: readonly PlacementViolation[]): string {
  const lines = violations.map(
    (v) =>
      `- experience[${v.entry_index}] cites answer "${v.requirement_id}": ${
        {
          unknown_entry: 'that experience entry does not exist in your output',
          unknown_bullet:
            'that entry has no bullet at the index you gave — number the bullet ' +
            'as it appears in your own output',
          unknown_requirement: 'no such answer was given',
          not_placeable:
            'the candidate did not place that answer at any role, so it may ' +
            'not appear as a bullet under an employer',
          wrong_role:
            'the candidate placed that answer at a different role than this one',
        }[v.problem]
      }`,
  );
  return (
    'Answered experience is placed under roles the candidate did not name:\n' +
    `${lines.join('\n')}\n\n` +
    'Move each one to a role the candidate named, or leave it out of the ' +
    'experience section entirely. Never move an employer, a title, or a date ' +
    'to make a placement fit.'
  );
}

function unsupported(
  claims: Partial<UnsupportedClaims>,
  document = 'resume',
): string | null {
  const lines = (Object.keys(CLAIM_RULES) as (keyof UnsupportedClaims)[])
    .filter((kind) => (claims[kind]?.length ?? 0) > 0)
    .map(
      (kind) => `These places ${CLAIM_RULES[kind]} ${claims[kind]?.join(', ')}`,
    );
  return lines.length > 0
    ? `${lines.join('\n')}\nReturn the full ${document} with only these corrected.`
    : null;
}

/**
 * What a rejected answer is sent back with. Names places and rules, never the
 * resume's text, an answer or an employer: it may end up on a span.
 */
export const CORRECTIONS = {
  /** The answer did not match the step's schema. */
  invalid: (detail: string): string =>
    `That response failed schema validation: ${detail}. ` +
    'Return the same content corrected to match the required schema exactly. ' +
    'Change only what the validation errors call out.',
  /** An answer became a bullet at a role the candidate did not name. */
  misplaced,
  /** A resume or letter states what the candidate did not. Null when it does not. */
  unsupported,
  /** The resume lost a role. Counts only, like every correction. */
  rolesLeftOut: (count: number): string =>
    `Your answer leaves out ${count} of the roles in the current resume. ` +
    'Return the full resume with an entry for every role it has, one bullet ' +
    'where a role matters little here. Copy every bullet you already wrote word ' +
    'for word, figures included: add the missing roles, and shorten nothing to ' +
    'make room for them.',
  /** An answer the candidate placed at a role was not used there. */
  unplaced: (ids: readonly string[]): string =>
    `No bullet uses these answers: ${ids.join(', ')}. Return the full resume ` +
    'with each one in a bullet of a role it names, cited in answer_placements. ' +
    'Where an answer says both what was done and what was not, the part that was done is a bullet: "I set no budgets, but I check the till every night" becomes "Check the till every night", cited for that answer even if it falls short of the requirement. Leave out only an answer that tells of no work at all. Copy every other bullet word for word, figures included.',
  /** The draft leaves out what it has room for. */
  thin: (roles: readonly number[], unproven: readonly string[]): string =>
    [
      roles.length > 0 &&
        `These roles have room for more bullets: ${roles.map((e) => `experience[${e}]`).join(', ')}. ` +
          'Where the resume says something about that same role that you left out, ' +
          'add it: first what proves a requirement, then what has a figure. Add ' +
          'nothing to a role the resume says no more about.',
      unproven.length > 0 &&
        `The summary proves too few must-haves. Name the strongest of these in it, in the posting's words: ${unproven.join(', ')}. ` +
          'Say only what the resume or an answer states: a skill that is only ' +
          'listed is named as a skill, and one the candidate does not have is ' +
          'left out.',
      'Return the full resume. Copy every bullet you already wrote word for word, figures included. The summary says its proof in other words than the bullets.',
    ]
      .filter(Boolean)
      .join('\n'),
  /** The resume speaks as "I". */
  firstPerson:
    'The resume says "I", "me", "my", "we" or "our" somewhere, or speaks of ' +
    '"the candidate" or of what they have not done. Return the full ' +
    'resume with those places reworded, or left out where they only say what the ' +
    'candidate did not do. Copy everything else word for word.',
  /** The translation has more or fewer strings than were sent. */
  wrongCount: (returned: number, expected: number): string =>
    `You returned ${returned} strings for ${expected} inputs. ` +
    `Return exactly ${expected}, one per input, in order.`,
};

/** How each model may be run. A step on a model that is not here fails the tests. */
const ACCEPTED: Record<string, { thinking: string[]; effort: boolean }> = {
  'claude-haiku-4-5': { thinking: ['off'], effort: false },
  'claude-haiku-5-5': { thinking: ['off', 'adaptive'], effort: true },
  'claude-sonnet-5': { thinking: ['off', 'adaptive'], effort: true },
  // Cannot answer without reasoning first.
  'claude-sonnet-5-6': { thinking: ['adaptive'], effort: true },
};

/**
 * Models whose provider keeps every request for 30 days. No step may use one:
 * the requests hold resumes.
 */
const RETAINS_REQUESTS = /^claude-(fable|mythos)-|^claude-opus-5-6/;

/** What is wrong with a configuration, each naming its step. Empty when nothing is. */
export function aiStepProblems(steps: AiSteps): string[] {
  return Object.entries(steps).flatMap(([name, step]) => {
    const parsed = StepSchema.safeParse(step);
    if (!parsed.success) {
      return parsed.error.issues.map(
        (issue) => `${name}: ${issue.path.join('.')} ${issue.message}`,
      );
    }
    return [step, ...(step.fallback ? [step.fallback] : [])].flatMap(
      ({ model, thinking, effort }) => {
        if (RETAINS_REQUESTS.test(model)) {
          return [`${name}: ${model} requires the provider to keep requests`];
        }
        const accepted = ACCEPTED[model];
        if (!accepted) return [`${name}: ${model} is not a known model`];
        return [
          ...(accepted.thinking.includes(thinking)
            ? []
            : [`${name}: ${model} does not accept thinking "${thinking}"`]),
          ...(effort && !accepted.effort
            ? [`${name}: ${model} has no effort setting`]
            : []),
        ];
      },
    );
  });
}

/** Checked, and with each system prompt put together once. */
function ready(steps: AiSteps): AiSteps {
  const problems = aiStepProblems(steps);
  if (problems.length > 0) {
    throw new Error(`AI steps are misconfigured: ${problems.join('; ')}`);
  }
  return Object.fromEntries(
    Object.entries(steps).map(([name, step]) => [
      name,
      {
        ...step,
        system:
          step.guide.length > 0
            ? `${step.system}\n\n${buildGuide(KNOWLEDGE_BASE, step.guide)}`
            : step.system,
      },
    ]),
  ) as unknown as AiSteps;
}

const PRODUCT = ready(STEPS);

/** The product's steps with some settings replaced, for tests and the benchmark. */
export function aiStepsWith(
  changes: Partial<Record<NodeName, Partial<AiStep<never>>>>,
): AiSteps {
  const steps: Record<string, object> = { ...STEPS };
  for (const [name, change] of Object.entries(changes)) {
    steps[name] = { ...steps[name], ...change };
  }
  return ready(steps as unknown as AiSteps);
}

/** How a step is configured: the only way anything reads it. */
export function aiStep<N extends NodeName>(
  name: N,
  steps: AiSteps = PRODUCT,
): AiSteps[N] {
  return steps[name];
}

/** The request a step sends, from the parts its message quotes. */
export function stepMessages<Parts>(
  step: AiStep<Parts>,
  parts: Parts,
): LlmMessage[] {
  return [
    { role: 'system', content: step.system },
    ...step.message(parts).map((content, i): LlmMessage => ({
      role: 'user',
      content,
      ...(i === 0 && step.cacheInput && { cacheBreakpoint: true }),
    })),
  ];
}
