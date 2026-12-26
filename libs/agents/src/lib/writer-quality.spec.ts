import {
  KNOWLEDGE_BASE,
  ModelBusyError,
  type LlmPort,
} from '@resumegraph/core';
import { describe, expect, it } from 'vitest';
import { makeWriter } from './nodes/writer.js';
import { aiStep } from './ai-steps.js';
import { gapAnalystMessages } from './prompts.js';
import {
  FakeLlm,
  sampleGapReport,
  sampleJobSpec,
  sampleTailored,
} from './testing/fake-llm.js';
import { RecordingTracer } from './testing/recording-tracer.js';

const RESUME =
  'Ada Lovelace — SRE at Acme (2020-01 – Present). Cut p99 latency 38% for 4,000 req/s on Kubernetes.';

const input = {
  resume_text: RESUME,
  job_spec: sampleJobSpec,
  gap_report: sampleGapReport,
  answers: [],
};

function withBullets(bullets: string[]) {
  return {
    ...sampleTailored,
    resume_object: {
      ...sampleTailored.resume_object,
      experience: [{ ...sampleTailored.resume_object.experience[0], bullets }],
    },
  };
}

describe('each node reads only its slice of the guide', () => {
  const ids = (dimension: string) =>
    KNOWLEDGE_BASE.rules
      .filter((r) => r.dimension === dimension)
      .map((r) => r.id);

  it('the writer reads every rule but the layout ones the template owns', () => {
    for (const rule of KNOWLEDGE_BASE.rules) {
      expect(aiStep('writer').system.includes(`[${rule.id}]`)).toBe(
        rule.dimension !== 'format-ats',
      );
    }
  });

  it('the analysts do not pay for rules they cannot apply', () => {
    for (const id of ids('format-ats')) {
      expect(aiStep('job_analyst').system).not.toContain(`[${id}]`);
      expect(aiStep('gap_analyst').system).not.toContain(`[${id}]`);
    }
    for (const id of ids('impact-quantification')) {
      expect(aiStep('job_analyst').system).not.toContain(`[${id}]`);
      expect(aiStep('gap_analyst').system).toContain(`[${id}]`);
    }
  });
});

describe('the role profile', () => {
  it('reaches the gap analyst, capped at five measures', () => {
    const spec = {
      ...sampleJobSpec,
      role_profile: {
        field: 'Accounting — financial reporting',
        success_measures: ['a', 'b', 'c', 'd', 'e', 'sixth-measure'],
      },
    };
    const turn = gapAnalystMessages(spec, 'RESUME')
      .map((m) => m.content)
      .join('\n');
    expect(turn).toContain('Accounting — financial reporting');
    expect(turn).not.toContain('sixth-measure');
  });
});

describe('the writer is held to the candidate’s figures', () => {
  it('sends an invented figure back by location, without the resume', async () => {
    const llm = new FakeLlm([
      { value: withBullets(['Cut p99 latency 45% for 4k req/s']) },
      { value: withBullets(['Cut p99 latency 38% for 4k req/s']) },
    ]);
    const { result } = await makeWriter({ llm })(input);

    expect(llm.calls).toHaveLength(2);
    const correction = llm.calls[1].messages.at(-1)?.content ?? '';
    expect(correction).toContain('experience[0].bullets[0]');
    expect(correction).not.toContain('Ada Lovelace');
    expect(result.resume_object.experience[0].bullets[0]).toContain('38%');
  });

  it('accepts figures the resume states, in any spelling', async () => {
    const llm = new FakeLlm([
      { value: withBullets(['Cut p99 latency 38% at 4k requests per second']) },
    ]);
    await makeWriter({ llm })(input);
    expect(llm.calls).toHaveLength(1);
  });
});

describe('an honest draft that could read better', () => {
  const untidy = withBullets(['Ran Kubernetes with my team']);
  const invented = withBullets(['Cut p99 latency 45%']);
  const invalid = { resume_object: {} };

  it('is asked for again, and the better one is used', async () => {
    const tidy = withBullets(['Ran Kubernetes with the team']);
    const llm = new FakeLlm([{ value: untidy }, { value: tidy }]);
    const { result } = await makeWriter({ llm })(input);
    expect(llm.calls).toHaveLength(2);
    expect(result.resume_object.experience[0].bullets).toEqual([
      'Ran Kubernetes with the team',
    ]);
  });

  it('is asked once, and only once, for what it had room to say', async () => {
    const thin = {
      ...sampleTailored,
      resume_object: { ...sampleTailored.resume_object, summary: 'Engineer' },
    };
    const llm = new FakeLlm([{ value: thin }, { value: thin }]);
    await makeWriter({ llm })(input);
    expect(llm.calls).toHaveLength(2);
    expect(llm.calls[1].messages.at(-1)?.content).toContain('kubernetes');
  });

  it.each([
    ['nothing better comes', [untidy, untidy, untidy]],
    ['the first answer was malformed', [invalid, untidy, untidy]],
    ['the next ones invent a figure', [untidy, invented, invented]],
    ['the next ones are malformed', [untidy, invalid, invalid]],
  ])('is still delivered when %s', async (_when, drafts) => {
    const llm = new FakeLlm(drafts.map((value) => ({ value })));
    const { result } = await makeWriter({ llm, repairAttempts: 2 })(input);
    expect(result.resume_object.experience[0].bullets).toEqual([
      'Ran Kubernetes with my team',
    ]);
  });

  it('is still delivered when the model is busy for the next one', async () => {
    const fake = new FakeLlm([{ value: untidy }]);
    const llm: LlmPort = {
      structured: (...call) =>
        fake.calls.length === 0
          ? fake.structured(...call)
          : Promise.reject(new ModelBusyError()),
    };
    const { result } = await makeWriter({ llm })(input);
    expect(result.resume_object.experience[0].bullets).toEqual([
      'Ran Kubernetes with my team',
    ]);
  });
});

describe('the bullet budget and the quality signals', () => {
  it('trims to budget and records counts, never text', async () => {
    const tracer = new RecordingTracer();
    const eight = Array.from(
      { length: 8 },
      (_, i) => `Operated Kubernetes cluster ${String.fromCharCode(97 + i)}`,
    );
    const llm = new FakeLlm([{ value: withBullets(eight) }]);
    const { result } = await makeWriter({ llm, tracer })(input);

    expect(result.resume_object.experience[0].bullets).toHaveLength(6);
    const attrs = tracer.spans.find((s) =>
      s.name.includes('writer'),
    )?.attributes;
    expect(attrs).toMatchObject({
      'cvgs.bullets_trimmed': 2,
      'cvgs.unsourced_figures': 0,
      'cvgs.unknown_employers': 0,
    });
    expect(typeof attrs?.['cvgs.must_have_keyword_coverage']).toBe('number');
    expect(JSON.stringify(attrs)).not.toContain('Operated');
  });
});

describe('facts and skills the candidate never stated', () => {
  it('sends a promotion back, and drops a stuffed skill without a call', async () => {
    const promoted = {
      ...sampleTailored,
      resume_object: {
        ...sampleTailored.resume_object,
        experience: [
          {
            ...sampleTailored.resume_object.experience[0],
            title: 'Principal SRE',
          },
        ],
      },
    };
    const stuffed = {
      ...sampleTailored,
      resume_object: {
        ...sampleTailored.resume_object,
        skills: [
          { category: 'Infrastructure', items: ['Kubernetes', 'Terraform'] },
        ],
      },
    };
    const tracer = new RecordingTracer();
    const llm = new FakeLlm([{ value: promoted }, { value: stuffed }]);
    const { result } = await makeWriter({ llm, tracer })(input);

    expect(llm.calls).toHaveLength(2);
    expect(llm.calls[1].messages.at(-1)?.content).toContain(
      'experience[0].title',
    );
    expect(result.resume_object.skills).toEqual([
      { category: 'Infrastructure', items: ['Kubernetes'] },
    ]);
    const attrs = tracer.spans.find((s) =>
      s.name.includes('writer'),
    )?.attributes;
    expect(attrs).toMatchObject({
      'cvgs.unsupported_titles': 1,
      'cvgs.skills_dropped': 1,
    });
  });
});
