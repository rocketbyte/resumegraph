import { deriveQuestions } from './interview.js';
import { sampleGapReport, sampleJobSpec } from './testing/fake-llm.js';

describe('deriveQuestions', () => {
  it('emits one question per weak requirement and none for strong evidence', () => {
    const questions = deriveQuestions(sampleGapReport, sampleJobSpec);

    expect(questions).toHaveLength(1);
    expect(questions[0].requirement_id).toBe('terraform');
    expect(questions[0].requirement).toBe(
      'Manage infrastructure with Terraform',
    );
    expect(questions[0].priority).toBe('must_have');
    expect(questions[0].question.length).toBeGreaterThan(0);
    // the strongly-matched kubernetes requirement produces no question
    expect(questions.some((q) => q.requirement_id === 'kubernetes')).toBe(
      false,
    );
  });
});
