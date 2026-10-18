import { describe, expect, it } from 'vitest';
import type { CoverLetter } from '@resumegraph/core';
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

  /*
   * A cover letter names employers in prose. An answer placed at the wrong job
   * is the same false claim here as in a bullet, in the document a hiring
   * manager reads most closely — so the attribution travels with the answer.
   */
  it('tells the letter which job an answer happened at', () => {
    const messages = coverLetterMessages(
      sampleJobSpec,
      [
        {
          ...answers[0],
          attribution: {
            kind: 'roles',
            role_keys: ['acme|sre|2020-01|Present'],
          },
          roles: [
            {
              role_key: 'acme|sre|2020-01|Present',
              company: 'Acme Corp',
              title: 'SRE',
              start: '2020-01',
              end: 'Present',
            },
          ],
        },
      ],
      'RESUME TEXT',
    );

    const joined = messages.map((m) => m.content).join('\n');
    expect(joined).toContain('WHERE:');
    expect(joined).toContain('SRE @ Acme Corp');
  });

  it('marks an answer the candidate tied to no job as untied', () => {
    const messages = coverLetterMessages(
      sampleJobSpec,
      [{ ...answers[0], attribution: { kind: 'outside_work' } }],
      'RESUME TEXT',
    );

    const joined = messages.map((m) => m.content).join('\n');
    expect(joined).toContain('not tied to one role');
    // And the rule that makes that marking mean something.
    expect(messages[0].content).toMatch(
      /never attribute .* they did not name/i,
    );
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

describe('the candidate notes', () => {
  const text = (notes?: Parameters<typeof coverLetterMessages>[3]) =>
    coverLetterMessages(sampleJobSpec, [], 'RESUME TEXT', notes)
      .map((m) => m.content)
      .join('\n');

  it('reach the writer as direction, not evidence', () => {
    const out = text({
      recipient: 'Dana Ruiz',
      emphasis: 'on-call leadership',
    });
    expect(out).toContain('CANDIDATE NOTES (direction only, not evidence)');
    expect(out).toContain('Address it to: Dana Ruiz');
    expect(out).toContain('Lead with: on-call leadership');
  });

  it('add nothing when there are none', () => {
    expect(text()).not.toContain('CANDIDATE NOTES');
    expect(text({})).not.toContain('CANDIDATE NOTES');
  });
});

describe('the letter is held to the candidate’s figures', () => {
  it('sends an invented figure back, by paragraph only', async () => {
    const invented = {
      ...sampleLetter,
      paragraphs: ['I cut deploy time by 70% across the team.'],
    };
    const honest = {
      ...sampleLetter,
      paragraphs: ['I cut deploy time sharply across the team.'],
    };
    const llm = new FakeLlm([{ value: invented }, { value: honest }]);
    const writer = makeCoverLetterWriter({
      llm,
      routing: {
        writerModel: 'writer-x',
        analystModel: 'analyst-x',
        extractorModel: 'extractor-x',
      },
    });

    const { letter } = await writer({
      resume_text: 'SRE at Acme. Automated deploys.',
      job_spec: sampleJobSpec,
      answers: [],
    });

    expect(llm.calls).toHaveLength(2);
    const correction = llm.calls[1].messages.at(-1)?.content ?? '';
    expect(correction).toContain('paragraphs[0]');
    expect(correction).toContain('letter');
    expect(letter.paragraphs[0]).not.toContain('70%');
  });
});
