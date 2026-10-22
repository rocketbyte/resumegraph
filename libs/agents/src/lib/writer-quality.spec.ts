import { KNOWLEDGE_BASE } from '@resumegraph/core';
import { describe, expect, it } from 'vitest';
import { makeWriter } from './nodes/writer.js';
import {
  GAP_ANALYST_SYSTEM,
  JOB_ANALYST_SYSTEM,
  WRITER_SYSTEM,
  gapAnalystMessages,
} from './prompts.js';
import {
  FakeLlm,
  sampleGapReport,
  sampleJobSpec,
  sampleTailored,
} from './testing/fake-llm.js';
import { RecordingTracer } from './testing/recording-tracer.js';
import type { ModelRouting } from './routing.js';

const routing: ModelRouting = {
  writerModel: 'writer-tier',
  analystModel: 'analyst-tier',
  extractorModel: 'extractor-tier',
};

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
      expect(WRITER_SYSTEM.includes(`[${rule.id}]`)).toBe(
        rule.dimension !== 'format-ats',
      );
    }
  });

  it('the analysts do not pay for rules they cannot apply', () => {
    for (const id of ids('format-ats')) {
      expect(JOB_ANALYST_SYSTEM).not.toContain(`[${id}]`);
      expect(GAP_ANALYST_SYSTEM).not.toContain(`[${id}]`);
    }
    for (const id of ids('impact-quantification')) {
      expect(JOB_ANALYST_SYSTEM).not.toContain(`[${id}]`);
      expect(GAP_ANALYST_SYSTEM).toContain(`[${id}]`);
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
    const { result } = await makeWriter({ llm, routing })(input);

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
    await makeWriter({ llm, routing })(input);
    expect(llm.calls).toHaveLength(1);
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
    const { result } = await makeWriter({ llm, routing, tracer })(input);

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
    const { result } = await makeWriter({ llm, routing, tracer })(input);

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
