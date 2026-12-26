import {
  JobSpecSchema,
  LlmIncompleteOutputError,
  LlmValidationExhaustedError,
  type LlmCallOptions,
  type LlmPort,
} from '@resumegraph/core';
import { createPipeline } from './graph.js';
import { aiStep } from './ai-steps.js';
import { callWithRepair, type DraftEvent } from './structured.js';
import { usageOfFailure } from './step-usage.js';
import { FakeLlm, sampleGapReport, sampleJobSpec } from './testing/fake-llm.js';

describe('bounded structured-output repair', () => {
  it('recovers when an invalid response is followed by a valid one', async () => {
    const llm = new FakeLlm([
      { value: { title: 'X' } }, // invalid: missing requirements -> ValidationError
      { value: sampleJobSpec }, // repaired
      { value: sampleGapReport },
    ]);
    const pipeline = createPipeline({ llm });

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
    const pipeline = createPipeline({ llm });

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
    const pipeline = createPipeline({ llm, repairAttempts: 1 });

    await expect(pipeline.analyze('RESUME', 'JOB')).rejects.toBeInstanceOf(
      LlmValidationExhaustedError,
    );
    // 2 attempts (initial + 1 repair) then typed failure — no further calls
    expect(llm.calls).toHaveLength(2);
  });

  it('counts every attempt, whether it was rejected or its step failed', async () => {
    const cost = { inputTokens: 100, outputTokens: 10, cacheReadTokens: 50 };
    const rejected = { value: { title: 'X' }, usage: cost };
    const llm = new FakeLlm([
      rejected,
      { value: sampleJobSpec, usage: cost },
      rejected,
      rejected,
      rejected,
    ]);

    const failure = await createPipeline({ llm })
      .analyze('RESUME', 'JOB')
      .catch((error: unknown) => error);

    // The step that finished is billed too, though its result is lost.
    expect(usageOfFailure(failure)).toEqual([
      expect.objectContaining({
        node: 'job_analyst',
        inputTokens: 200,
        outputTokens: 20,
        cacheReadTokens: 100,
        attempts: 2,
        models: ['claude-haiku-5-5', 'claude-haiku-5-5'],
      }),
      expect.objectContaining({
        node: 'gap_analyst',
        inputTokens: 300,
        outputTokens: 30,
        attempts: 3,
        failed: true,
      }),
    ]);
  });

  it('does not repair a response the provider cut off', async () => {
    const structured = vi.fn(async () => {
      throw new LlmIncompleteOutputError('max_tokens');
    });
    const llm = { structured } as unknown as LlmPort;

    await expect(
      callWithRepair(llm, JobSpecSchema, [], aiStep('job_analyst')),
    ).rejects.toBeInstanceOf(LlmIncompleteOutputError);
    // A retry at the same cap pays for the same truncation.
    expect(structured).toHaveBeenCalledTimes(1);
  });

  it('gives the last attempt to the stronger model', async () => {
    const wrong = { value: { title: 'X' } };
    const llm = new FakeLlm([wrong, wrong, { value: sampleJobSpec }]);

    await callWithRepair(llm, JobSpecSchema, [], aiStep('job_analyst'));

    expect(llm.calls.map((c) => c.model)).toEqual([
      'claude-haiku-5-5',
      'claude-haiku-5-5',
      'claude-sonnet-5',
    ]);
  });

  it('asks the stronger model once when the first refuses', async () => {
    const asked: string[] = [];
    const refusing = {
      structured: async (_s: unknown, _m: unknown, opts: LlmCallOptions) => {
        asked.push(opts.model);
        throw new LlmIncompleteOutputError('refusal');
      },
    } as unknown as LlmPort;

    await expect(
      callWithRepair(refusing, JobSpecSchema, [], aiStep('job_analyst')),
    ).rejects.toBeInstanceOf(LlmIncompleteOutputError);
    expect(asked).toEqual(['claude-haiku-5-5', 'claude-sonnet-5']);
  });

  it('uses the stronger model’s answer when it does not refuse', async () => {
    const llm = {
      structured: async (_s: unknown, _m: unknown, opts: LlmCallOptions) => {
        if (opts.model === 'claude-haiku-5-5')
          throw new LlmIncompleteOutputError('refusal');
        return { value: sampleJobSpec, usage: undefined };
      },
    } as unknown as LlmPort;

    const { value, usage } = await callWithRepair(
      llm,
      JobSpecSchema,
      [],
      aiStep('job_analyst'),
    );
    expect(value).toEqual(sampleJobSpec);
    expect(usage.models).toEqual(['claude-haiku-5-5', 'claude-sonnet-5']);
  });

  it('says a draft was thrown away before it sends the next one', async () => {
    const llm = new FakeLlm([
      { value: { title: 'X' } },
      { value: sampleJobSpec },
    ]);
    const seen: DraftEvent['type'][] = [];

    await callWithRepair(llm, JobSpecSchema, [], aiStep('job_analyst'), {
      onDraft: (event) => seen.push(event.type),
    });

    expect(seen).toEqual(['delta', 'delta', 'restart', 'delta', 'delta']);
  });
});
