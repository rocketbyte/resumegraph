import { describe, expect, it } from 'vitest';
import {
  CORRECTIONS,
  aiStep,
  aiStepProblems,
  aiStepsWith,
} from './ai-steps.js';

describe('the configuration of the AI steps', () => {
  it('is refused, naming the step, when a model cannot run as configured', () => {
    // Sonnet 5.6 rejects every request that turns its reasoning off.
    expect(() =>
      aiStepsWith({ writer: { model: 'claude-sonnet-5-6', thinking: 'off' } }),
    ).toThrow(/writer: claude-sonnet-5-6 does not accept thinking "off"/);
    // A fallback runs rarely, so nobody would notice it was wrong.
    expect(() =>
      aiStepsWith({
        profile_merger: { fallback: { model: 'claude-typo', thinking: 'off' } },
      }),
    ).toThrow(/profile_merger: claude-typo is not a known model/);
  });

  it('never sends a resume to a model whose provider keeps requests', () => {
    expect(() =>
      aiStepsWith({
        writer: { model: 'claude-opus-5-6', thinking: 'adaptive' },
      }),
    ).toThrow(/writer: claude-opus-5-6 requires the provider to keep requests/);
  });

  it('is valid as shipped, with a stronger model behind every step', () => {
    const steps = aiStepsWith({});
    expect(aiStepProblems(steps)).toEqual([]);
    for (const [name, step] of Object.entries(steps)) {
      expect(step.fallback?.model, name).not.toBe(step.model);
      expect(step.fallback, name).toBeDefined();
    }
  });

  it('copies a document without the rules on how a resume should read', () => {
    expect(aiStep('profile_structurer').system).not.toContain(
      '[quantified-bullets]',
    );
  });
});

describe('what a rejected answer is sent back with', () => {
  it('names identifiers and the rule, never the content', () => {
    const message = CORRECTIONS.misplaced([
      { entry_index: 1, requirement_id: 'terraform', problem: 'wrong_role' },
    ]);
    expect(message).toContain('experience[1]');
    expect(message).toContain('terraform');
  });

  it('says what to fix without quoting the resume, and nothing when all is well', () => {
    expect(
      CORRECTIONS.unsupported({ figures: ['experience[0].bullets[1]'] }),
    ).toContain('experience[0].bullets[1]');
    expect(CORRECTIONS.unsupported({ figures: [], titles: [] })).toBeNull();
  });
});
