import { LlmIncompleteOutputError } from '@resumegraph/core';
import { aiStepsWith } from './ai-steps.js';
import { createPipeline } from './graph.js';
import {
  FakeLlm,
  sampleGapReport,
  sampleJobSpec,
  sampleTailored,
} from './testing/fake-llm.js';

describe('analyze segment', () => {
  it('produces a job_spec and gap_report, each on its own model', async () => {
    const llm = new FakeLlm([
      { value: sampleJobSpec },
      { value: sampleGapReport },
    ]);
    const steps = aiStepsWith({
      job_analyst: { model: 'claude-haiku-5-5' },
      gap_analyst: { model: 'claude-sonnet-5' },
    });
    const pipeline = createPipeline({ llm, steps });

    const result = await pipeline.analyze(
      'SRE at Acme (2020-01 – Present) — ran production Kubernetes',
      'JOB',
    );

    expect(result.job_spec.title).toBe(sampleJobSpec.title);
    expect(result.gap_report.match_score).toBe(55);
    // Exactly two calls, each on the model configured for its step.
    expect(llm.calls).toHaveLength(2);
    expect(llm.calls.map((c) => c.model)).toEqual([
      'claude-haiku-5-5',
      'claude-sonnet-5',
    ]);
    // usage attributed per node
    expect(result.usage.map((u) => u.node)).toEqual([
      'job_analyst',
      'gap_analyst',
    ]);
  });

  it('asks for the roles in the resume only when no record names them', async () => {
    const analyze = async (rolesKnown: boolean) => {
      const llm = new FakeLlm([
        { value: sampleJobSpec },
        { value: sampleGapReport },
      ]);
      const { gap_report } = await createPipeline({ llm }).analyze(
        'SRE at Acme',
        'JOB',
        { rolesKnown },
      );
      return gap_report.roles;
    };

    expect(await analyze(false)).toEqual(sampleGapReport.roles);
    expect(await analyze(true)).toEqual([]);
  });
});

describe('write segment', () => {
  it('streams deltas then a validated TailoredResume', async () => {
    const llm = new FakeLlm([{ value: sampleTailored }]);
    const pipeline = createPipeline({ llm });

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
      else if (ev.type === 'result') tailored = ev.tailored;
    }

    expect(deltas.length).toBeGreaterThan(0);
    expect(tailored?.still_missing).toContain('terraform');
    expect(llm.calls).toHaveLength(1);
    expect(llm.calls[0].stream).toBe(true);
  });
});

describe('a step that fails while its text is still being read', () => {
  it('fails its reader, and nothing else', async () => {
    const pipeline = createPipeline({
      llm: {
        structured: async (_schema, _messages, opts) => {
          opts.onDelta?.('{"resume_object":');
          throw new LlmIncompleteOutputError('max_tokens');
        },
      },
    });
    const events = pipeline.write({
      resume_text: 'SRE at Acme (2020-01 – Present)',
      job_spec: sampleJobSpec,
      gap_report: sampleGapReport,
      answers: [],
    });

    await events.next();
    // A slow client: the failure is waiting long before anyone asks for it.
    await new Promise((resolve) => setTimeout(resolve, 10));

    await expect(events.next()).rejects.toBeInstanceOf(
      LlmIncompleteOutputError,
    );
  });
});

describe('full run', () => {
  it('makes exactly three LLM calls and bridges the two segments', async () => {
    const llm = new FakeLlm([
      { value: sampleJobSpec },
      { value: sampleGapReport },
      { value: sampleTailored },
    ]);
    const pipeline = createPipeline({ llm });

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
