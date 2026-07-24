import { describe, expect, it } from 'vitest';
import type { CoverLetter } from '@cvgs/core';
import { coverLetterMessages, makeCoverLetterWriter } from './cover-letter.js';
import { FakeLlm, sampleJobSpec } from './testing/fake-llm.js';

const answers = [
  {
    requirement_id: 'terraform',
    question: 'Have you used Terraform?',
    answer: 'Yes, provisioned prod infra for 2 years.',
  },
];

const sampleLetter: CoverLetter = {
  greeting: 'Dear Hiring Team,',
  paragraphs: ['I bring production Kubernetes and Terraform experience.'],
  closing: 'Sincerely,',
  signature: 'Ada Lovelace',
  still_missing: [],
};

describe('coverLetterMessages', () => {
  it('leads with the resume (cache breakpoint) and includes only grounded inputs', () => {
    const messages = coverLetterMessages(sampleJobSpec, answers, 'RESUME TEXT');
    // System carries the grounding instruction + GUIDE.
    expect(messages[0].role).toBe('system');
    expect(messages[0].content).toMatch(/never invent/i);
    // Resume is first after system and carries the cache breakpoint (stable prefix).
    expect(messages[1].content).toContain('RESUME TEXT');
    expect(messages[1].cacheBreakpoint).toBe(true);
    // The candidate's confirmed answer is present; nothing else is invented.
    const joined = messages.map((m) => m.content).join('\n');
    expect(joined).toContain('provisioned prod infra');
    expect(joined).toContain(sampleJobSpec.title);
  });
});

describe('makeCoverLetterWriter', () => {
  it('produces the structured letter with usage and streams deltas', async () => {
    const llm = new FakeLlm([{ value: sampleLetter }]);
    const deltas: string[] = [];
    const writer = makeCoverLetterWriter({
      llm,
      routing: {
        writerModel: 'writer-x',
        analystModel: 'analyst-x',
        extractorModel: 'extractor-x',
      },
    });

    const { letter, usage } = await writer(
      { resume_text: 'RESUME', job_spec: sampleJobSpec, answers },
      (t) => deltas.push(t),
    );

    expect(letter.signature).toBe('Ada Lovelace');
    expect(usage.inputTokens).toBeGreaterThan(0);
    expect(deltas.join('')).toContain('drafting');
    // Uses the writer model tier and streamed.
    expect(llm.calls[0].model).toBe('writer-x');
    expect(llm.calls[0].stream).toBe(true);
  });
});
