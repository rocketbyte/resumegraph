import { LlmValidationExhaustedError } from '@cvgs/core';
import { createPipeline } from './graph.js';
import type { ModelRouting } from './routing.js';
import { FakeLlm, sampleGapReport, sampleJobSpec } from './testing/fake-llm.js';

const routing: ModelRouting = {
  writerModel: 'writer-opus',
  analystModel: 'analyst-sonnet',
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
});
