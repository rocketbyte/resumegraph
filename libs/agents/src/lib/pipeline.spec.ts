import { createPipeline } from './graph.js';
import type { ModelRouting } from './routing.js';
import {
  FakeLlm,
  sampleGapReport,
  sampleJobSpec,
  sampleTailored,
} from './testing/fake-llm.js';

const routing: ModelRouting = {
  writerModel: 'writer-opus',
  analystModel: 'analyst-sonnet',
  extractorModel: 'extractor-haiku',
};

describe('analyze segment', () => {
  it('produces a job_spec and gap_report, each on its own tier', async () => {
    const llm = new FakeLlm([
      { value: sampleJobSpec },
      { value: sampleGapReport },
    ]);
    const pipeline = createPipeline({ llm, routing });

    const result = await pipeline.analyze(
      'SRE at Acme (2020-01 – Present) — ran production Kubernetes',
      'JOB',
    );

    expect(result.job_spec.title).toBe(sampleJobSpec.title);
    expect(result.gap_report.match_score).toBe(55);
    // Exactly two calls. `job_analyst` does mechanical extraction and routes to
    // the cheaper extractor tier; `gap_analyst` makes the strong/partial/none
    // judgement and stays on the analyst tier.
    expect(llm.calls).toHaveLength(2);
    expect(llm.calls.map((c) => c.model)).toEqual([
      'extractor-haiku',
      'analyst-sonnet',
    ]);
    // usage attributed per node
    expect(result.usage.map((u) => u.node)).toEqual([
      'job_analyst',
      'gap_analyst',
    ]);
  });
});

describe('write segment', () => {
  it('streams deltas then a validated TailoredResume via the writer tier', async () => {
    const llm = new FakeLlm([{ value: sampleTailored }]);
    const pipeline = createPipeline({ llm, routing });

    const deltas: string[] = [];
    let tailored;
    for await (const ev of pipeline.write({
      resume_text:
        'SRE at Acme (2020-01 – Present) — ran production Kubernetes',
      job_spec: sampleJobSpec,
      gap_report: sampleGapReport,
      answers: [],
    })) {
      if (ev.type === 'delta') deltas.push(ev.text);
      else tailored = ev.tailored;
    }

    expect(deltas.length).toBeGreaterThan(0);
    expect(tailored?.still_missing).toContain('terraform');
    expect(llm.calls).toHaveLength(1);
    expect(llm.calls[0].model).toBe('writer-opus');
    expect(llm.calls[0].stream).toBe(true);
  });
});

describe('full run', () => {
  it('makes exactly three LLM calls and bridges the two segments', async () => {
    const llm = new FakeLlm([
      { value: sampleJobSpec },
      { value: sampleGapReport },
      { value: sampleTailored },
    ]);
    const pipeline = createPipeline({ llm, routing });

    const { analysis, tailored } = await pipeline.run(
      'SRE at Acme (2020-01 – Present) — ran production Kubernetes',
      'JOB',
      [
        {
          requirement_id: 'terraform',
          question: 'Terraform?',
          answer: 'Yes, 3 years',
        },
      ],
    );

    expect(llm.calls).toHaveLength(3);
    expect(analysis.job_spec.requirements).toHaveLength(2);
    expect(tailored.resume_object.name).toBe('Ada Lovelace');
  });
});
