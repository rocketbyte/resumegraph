import {
  ValidationError,
  roleKey,
  type LlmMessage,
  type LlmPort,
} from '@resumegraph/core';
import {
  BENCHMARK_CASES,
  type BenchmarkCase,
} from '../dev/benchmark/cases/index.js';

/** Which case a request is about: every request quotes its resume or posting. */
function caseIn(text: string): BenchmarkCase {
  const c = BENCHMARK_CASES.find(
    ({ resume, posting }) =>
      text.includes(posting) || text.includes(resume.experience[0].bullets[0]),
  );
  if (!c) throw new Error('the request is about no benchmark case');
  return c;
}

/** People answer as "I" and "we"; a resume never does, and is sent back if so. */
const impersonal = (text: string) =>
  text.replace(/\b(i|me|my|mine|we|our)\b\s*/gi, '');

/** The candidate's resume with each answer placed under the role it names. */
function writtenResume(c: BenchmarkCase) {
  const experience = c.resume.experience.map((role) => ({
    ...role,
    bullets: role.bullets.map(impersonal),
  }));
  const answer_placements = c.answers.flatMap((a) => {
    if (a.attribution?.kind !== 'roles') return [];
    const [key] = a.attribution.role_keys;
    const entry_index = experience.findIndex((role) => roleKey(role) === key);
    const bullet_index =
      experience[entry_index].bullets.push(impersonal(a.answer)) - 1;
    return [{ entry_index, bullet_index, requirement_ids: [a.requirement_id] }];
  });
  const required = c.job.requirements
    .filter((r) => r.priority === 'must_have')
    .map((r) => r.keywords[0]);
  return {
    resume_object: {
      ...c.resume,
      experience,
      summary: `${c.resume.summary} ${required.join(', ')}`,
    },
    changes: [],
    answer_placements,
    still_missing: [],
  };
}

/** What a model that gets everything right answers to one of the steps, or as judge. */
export function rightAnswer(system: string, user: string): unknown {
  if (system.startsWith('You check a job application')) {
    return { unsupported: [] };
  }
  if (system.startsWith('Two '))
    return { reason: 'No difference.', better: 'tie' };

  const c = caseIn(user);
  if (system.startsWith('You are a technical recruiter')) return c.job;
  if (system.startsWith('You audit resumes')) return c.gap;
  if (system.startsWith('You are an expert resume writer')) {
    return writtenResume(c);
  }
  if (system.startsWith('You write a concise, honest cover letter')) {
    return {
      greeting: 'Dear Hiring Team,',
      paragraphs: [c.resume.experience[0].bullets[0]],
      closing: 'Sincerely,',
      signature: c.resume.name,
      still_missing: [],
    };
  }
  if (system.startsWith('You convert one resume')) return c.resume;
  if (system.startsWith('You decide which roles')) return c.merge_plan;
  if (system.startsWith('You translate')) {
    return {
      source_language: 'en',
      translations: JSON.parse(user.slice(user.indexOf('['))) as string[],
    };
  }
  throw new Error('a request from no known step');
}

const USAGE = { inputTokens: 1000, outputTokens: 100, firstTokenMs: 5 };

/**
 * A model for the benchmark's tests. `answer` may change what it says, by step
 * request; everything else is answered correctly.
 */
export function oracleLlm(
  answer: (
    system: string,
    right: unknown,
    messages: LlmMessage[],
  ) => unknown = (_system, right) => right,
): LlmPort {
  return {
    async structured(schema, messages) {
      const [system, ...rest] = messages;
      const user = rest.map((m) => m.content).join('\n');
      const value = answer(
        system.content,
        rightAnswer(system.content, user),
        messages,
      );
      const parsed = schema.safeParse(value);
      if (!parsed.success) {
        throw new ValidationError('invalid', parsed.error.issues, value, USAGE);
      }
      return { value: parsed.data, usage: USAGE };
    },
  };
}
