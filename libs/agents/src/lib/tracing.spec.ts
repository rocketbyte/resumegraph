import { createPipeline } from './graph.js';
import type { ModelRouting } from './routing.js';
import { RecordingTracer } from './testing/recording-tracer.js';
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

/** Text that must never reach a span attribute. */
const RESUME =
  'Ada Lovelace — ada@example.com — SRE at Acme (2020-01 – Present), ran production Kubernetes';
const JOB = 'Site Reliability Engineer at Acme. Must know Terraform.';
const ANSWER = 'I provisioned three VPCs with Terraform at my last employer.';

describe('node reporting', () => {
  it('reports one span per analyze node, named for the node and tagged with its tier', async () => {
    const tracer = new RecordingTracer();
    const llm = new FakeLlm([
      { value: sampleJobSpec },
      { value: sampleGapReport },
    ]);

    await createPipeline({ llm, routing, tracer }).analyze(RESUME, JOB);

    expect(tracer.spans.map((s) => s.name)).toEqual([
      'job_analyst',
      'gap_analyst',
    ]);
    expect(
      tracer.spans.map((s) => s.attributes['gen_ai.request.model']),
    ).toEqual(['extractor-haiku', 'analyst-sonnet']);
    expect(tracer.spans.every((s) => s.ended)).toBe(true);
  });

  it('reports token usage split by billing disposition, and the attempt count', async () => {
    const tracer = new RecordingTracer();
    const llm = new FakeLlm([
      {
        value: sampleJobSpec,
        usage: {
          inputTokens: 100,
          outputTokens: 20,
          cacheReadTokens: 900,
          cacheWriteTokens: 5,
        },
      },
      { value: sampleGapReport },
    ]);

    await createPipeline({ llm, routing, tracer }).analyze(RESUME, JOB);

    expect(tracer.spans[0].attributes).toMatchObject({
      'gen_ai.usage.input_tokens': 100,
      'gen_ai.usage.output_tokens': 20,
      'gen_ai.usage.cache_read_tokens': 900,
      'gen_ai.usage.cache_write_tokens': 5,
      // one call, no repair
      'cvgs.llm.attempts': 1,
    });
  });

  it('counts a repaired call as the attempts it actually cost', async () => {
    const tracer = new RecordingTracer();
    // First response is invalid, so the node re-prompts: two full-price calls.
    const llm = new FakeLlm([
      { value: { not: 'a job spec' } },
      { value: sampleJobSpec },
      { value: sampleGapReport },
    ]);

    await createPipeline({ llm, routing, tracer }).analyze(RESUME, JOB);

    expect(tracer.spans[0].attributes['cvgs.llm.attempts']).toBe(2);
  });

  it('reports the writer, which is not a graph node and so has no span otherwise', async () => {
    const tracer = new RecordingTracer();
    const llm = new FakeLlm([{ value: sampleTailored }]);

    for await (const _ of createPipeline({ llm, routing, tracer }).write({
      resume_text: RESUME,
      job_spec: sampleJobSpec,
      gap_report: sampleGapReport,
      answers: [
        { requirement_id: 'terraform', question: 'Terraform?', answer: ANSWER },
      ],
    })) {
      /* drain */
    }

    expect(tracer.spans.map((s) => s.name)).toEqual(['writer']);
    // The span must enclose the whole streamed call, not end when streaming began.
    expect(tracer.spans[0].ended).toBe(true);
    expect(tracer.spans[0].attributes['cvgs.answers']).toBe(1);
  });

  it('records a failing node as ended, and re-raises unchanged', async () => {
    const tracer = new RecordingTracer();
    const llm = new FakeLlm([]); // no responses queued → the port throws

    await expect(
      createPipeline({ llm, routing, tracer }).analyze(RESUME, JOB),
    ).rejects.toThrow('no more responses queued');
    expect(tracer.spans[0].ended).toBe(true);
    expect(tracer.spans[0].error).toBeInstanceOf(Error);
  });
});

describe('the PII boundary', () => {
  it('never records the resume, the posting, or an answer as an attribute', async () => {
    const tracer = new RecordingTracer();
    const llm = new FakeLlm([
      { value: sampleJobSpec },
      { value: sampleGapReport },
      { value: sampleTailored },
    ]);
    const pipeline = createPipeline({ llm, routing, tracer });

    await pipeline.analyze(RESUME, JOB);
    for await (const _ of pipeline.write({
      resume_text: RESUME,
      job_spec: sampleJobSpec,
      gap_report: sampleGapReport,
      answers: [
        { requirement_id: 'terraform', question: 'Terraform?', answer: ANSWER },
      ],
    })) {
      /* drain */
    }

    const recorded = tracer.allValues().join('\n');
    for (const secret of [
      RESUME,
      JOB,
      ANSWER,
      'Ada Lovelace',
      'ada@example.com',
    ]) {
      expect(recorded).not.toContain(secret);
    }
  });

  it('records only scalars, so no state object can travel as an attribute', async () => {
    const tracer = new RecordingTracer();
    const llm = new FakeLlm([
      { value: sampleJobSpec },
      { value: sampleGapReport },
    ]);

    await createPipeline({ llm, routing, tracer }).analyze(RESUME, JOB);

    for (const span of tracer.spans) {
      for (const value of Object.values(span.attributes)) {
        expect(['string', 'number', 'boolean']).toContain(typeof value);
      }
    }
  });
});

describe('without a tracer', () => {
  it('produces identical results and touches no observability path', async () => {
    const traced = new FakeLlm([
      { value: sampleJobSpec },
      { value: sampleGapReport },
    ]);
    const untraced = new FakeLlm([
      { value: sampleJobSpec },
      { value: sampleGapReport },
    ]);

    const withTracer = await createPipeline({
      llm: traced,
      routing,
      tracer: new RecordingTracer(),
    }).analyze(RESUME, JOB);
    const without = await createPipeline({ llm: untraced, routing }).analyze(
      RESUME,
      JOB,
    );

    // How long each took is the one thing that may differ.
    const untimed = (result: typeof without) => ({
      ...result,
      usage: result.usage.map((u) => ({ ...u, durationMs: 0 })),
    });
    expect(untimed(without)).toEqual(untimed(withTracer));
  });
});
