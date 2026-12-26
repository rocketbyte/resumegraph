import { roleKey, type ResumeObject } from '@resumegraph/core';
import { describe, expect, it } from 'vitest';
import { makeWriter } from './nodes/writer.js';
import {
  FakeLlm,
  sampleGapReport,
  sampleJobSpec,
  sampleTailored,
} from './testing/fake-llm.js';
import type { PipelineDeps } from './state.js';

/**
 * The writer places answered experience, and `profile-ingestion` folds what it
 * placed into a record with no TTL. A bullet filed under an employer the
 * candidate did not name is therefore not a formatting mistake — it is a false
 * statement about their life, made durable. These are the tests that it does
 * not get to be persisted quietly.
 */

const ACME = {
  company: 'Acme',
  title: 'SRE',
  start: '2020-01',
  end: 'Present',
  bullets: ['Operated production Kubernetes clusters'],
  tech: ['Kubernetes'],
};
const GLOBEX = {
  company: 'Globex',
  title: 'Engineer',
  start: '2017-01',
  end: '2019-12',
  bullets: ['Built internal tools'],
  tech: [],
};

const grounding: ResumeObject = {
  name: 'Ada Lovelace',
  contact: {},
  links: [],
  custom_sections: [],
  achievements: [],
  courses: [],
  passions: [],
  languages: [],
  section_headings: {},
  summary: '',
  skills: [],
  experience: [ACME, GLOBEX],
  education: [],
  certifications: [],
};

/** A writer output whose experience is the record's, plus declared placements. */
function output(
  placements: { entry_index: number; requirement_ids: string[] }[],
) {
  return {
    ...sampleTailored,
    resume_object: {
      ...grounding,
      summary: 'SRE who runs Kubernetes with Terraform',
    },
    answer_placements: placements,
  };
}

function deps(llm: FakeLlm): PipelineDeps {
  return { llm, repairAttempts: 2 };
}

const answers = [
  {
    requirement_id: 'terraform',
    question: 'Have you provisioned infrastructure with Terraform?',
    answer: 'Yes — I ran the whole estate through it.',
    attribution: { kind: 'roles' as const, role_keys: [roleKey(ACME)] },
  },
];

const input = {
  resume_text:
    'SRE at Acme (2020-01 – Present); Engineer at Globex (2017-01 – 2019-12).',
  job_spec: sampleJobSpec,
  gap_report: sampleGapReport,
  answers,
  grounding,
};

describe('writer placement enforcement', () => {
  it('accepts a bullet placed at the role the candidate named', async () => {
    const llm = new FakeLlm([
      { value: output([{ entry_index: 0, requirement_ids: ['terraform'] }]) },
    ]);
    const result = await makeWriter(deps(llm))(input);

    expect(llm.calls).toHaveLength(1); // no repair
    expect(result.result.answer_placements).toHaveLength(1);
  });

  it('sends a bullet placed at the wrong employer back to the writer', async () => {
    const llm = new FakeLlm([
      // Acme's Terraform work, filed under Globex.
      { value: output([{ entry_index: 1, requirement_ids: ['terraform'] }]) },
      { value: output([{ entry_index: 0, requirement_ids: ['terraform'] }]) },
    ]);
    const result = await makeWriter(deps(llm))(input);

    expect(llm.calls).toHaveLength(2);
    expect(result.result.answer_placements).toEqual([
      { entry_index: 0, requirement_ids: ['terraform'] },
    ]);
  });

  it('tells the writer what to fix without quoting anyone', async () => {
    const llm = new FakeLlm([
      { value: output([{ entry_index: 1, requirement_ids: ['terraform'] }]) },
      { value: output([{ entry_index: 0, requirement_ids: ['terraform'] }]) },
    ]);
    await makeWriter(deps(llm))(input);

    const repair = llm.calls[1].messages.at(-1)?.content as string;
    expect(repair).toContain('experience[1]');
    expect(repair).toContain('terraform');
    // The repair message is re-sent and may reach a span. No PII in it.
    for (const leak of ['Acme', 'Globex', 'Ada', 'whole estate']) {
      expect(repair).not.toContain(leak);
    }
  });

  it('fails rather than persisting a writer that will not place it correctly', async () => {
    const wrong = {
      value: output([{ entry_index: 1, requirement_ids: ['terraform'] }]),
    };
    const llm = new FakeLlm([wrong, wrong, wrong]);

    await expect(makeWriter(deps(llm))(input)).rejects.toThrow(
      /semantic check/i,
    );
    // Bounded: the repair budget is spent, not looped through at writer prices.
    expect(llm.calls).toHaveLength(3);
  });

  it('asks once for an answer no bullet uses, and accepts that it has none', async () => {
    const without = { value: output([]) };
    const llm = new FakeLlm([without, without]);
    const { result } = await makeWriter(deps(llm))({
      ...input,
      answers: [{ ...answers[0], answer: 'No, never used it there.' }],
    });

    expect(llm.calls).toHaveLength(2);
    expect(llm.calls[1].messages.at(-1)?.content).toContain('terraform');
    expect(result.answer_placements).toEqual([]);
  });

  it('refuses to place an answer the candidate tied to no role', async () => {
    const llm = new FakeLlm([
      { value: output([{ entry_index: 0, requirement_ids: ['terraform'] }]) },
      { value: output([]) },
    ]);
    const result = await makeWriter(deps(llm))({
      ...input,
      answers: [{ ...answers[0], attribution: { kind: 'outside_work' } }],
    });

    expect(llm.calls).toHaveLength(2);
    expect(result.result.answer_placements).toEqual([]);
  });

  it('checks nothing when the run has no record to place against', async () => {
    // A candidate with no career record: no roles were offered, so no
    // attribution exists and there is no claim to contradict.
    const llm = new FakeLlm([
      { value: output([{ entry_index: 1, requirement_ids: ['terraform'] }]) },
    ]);
    const result = await makeWriter(deps(llm))({
      ...input,
      answers: [{ ...answers[0], attribution: undefined }],
      grounding: undefined,
    });

    expect(llm.calls).toHaveLength(1);
    expect(result.result.answer_placements).toHaveLength(1);
  });
});
