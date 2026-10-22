import {
  JobSpecSchema,
  LlmIncompleteOutputError,
  LlmValidationExhaustedError,
  type LlmPort,
} from '@resumegraph/core';
import { createPipeline } from './graph.js';
import { callWithRepair } from './structured.js';
import type { ModelRouting } from './routing.js';
import { FakeLlm, sampleGapReport, sampleJobSpec } from './testing/fake-llm.js';

const routing: ModelRouting = {
  writerModel: 'writer-opus',
  analystModel: 'analyst-sonnet',
  extractorModel: 'extractor-haiku',
};

describe('bounded structured-output repair', () => {
  it('recovers when an invalid response is followed by a valid one', async () => {
    const llm = new FakeLlm([
      { value: { title: 'X' } }, // invalid: missing requirements -> ValidationError
      { value: sampleJobSpec }, // repaired
      { value: sampleGapReport },
    ]);
    const pipeline = createPipeline({ llm, routing });

    const result = await pipeline.analyze('RESUME', 'JOB');

    expect(result.job_spec.title).toBe(sampleJobSpec.title);
    // job_analyst was called twice (fail + repair), then gap_analyst once
    expect(llm.calls).toHaveLength(3);
  });

  it('re-prompts with the rejected output, not a blind regeneration', async () => {
    const rejected = { title: 'X' };
    const llm = new FakeLlm([
      { value: rejected },
      { value: sampleJobSpec },
      { value: sampleGapReport },
    ]);
    const pipeline = createPipeline({ llm, routing });

    await pipeline.analyze('RESUME', 'JOB');

    // The repair call must show the model what it produced — otherwise it is
    // asked to fix a response it cannot see and tends to reproduce the fault,
    // burning the whole cap at full price.
    const repairTurns = llm.calls[1].messages;
    const assistant = repairTurns.filter((m) => m.role === 'assistant');
    expect(assistant).toHaveLength(1);
    expect(assistant[0].content).toBe(JSON.stringify(rejected));
    expect(repairTurns.at(-1)?.role).toBe('user');
    expect(repairTurns.at(-1)?.content).toContain('failed schema validation');
  });

  it('fails typed after exhausting the repair cap, without looping', async () => {
    const llm = new FakeLlm([
      { value: { title: 'X' } },
      { value: { title: 'X' } },
    ]);
    const pipeline = createPipeline({ llm, routing, repairAttempts: 1 });

    await expect(pipeline.analyze('RESUME', 'JOB')).rejects.toBeInstanceOf(
      LlmValidationExhaustedError,
    );
    // 2 attempts (initial + 1 repair) then typed failure — no further calls
    expect(llm.calls).toHaveLength(2);
  });

  it('does not repair a response the provider cut off', async () => {
    const structured = vi.fn(async () => {
      throw new LlmIncompleteOutputError('max_tokens');
    });
    const llm = { structured } as unknown as LlmPort;

    await expect(
      callWithRepair(llm, JobSpecSchema, [], { model: 'm' }),
    ).rejects.toBeInstanceOf(LlmIncompleteOutputError);
    // A retry at the same cap pays for the same truncation.
    expect(structured).toHaveBeenCalledTimes(1);
  });
});
