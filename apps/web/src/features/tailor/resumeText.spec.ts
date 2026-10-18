import { describe, expect, it } from 'vitest';
import { presentedResumeText } from './resumeText';

const RESUME = {
  resume_object: {
    name: 'Ada Lovelace',
    contact: { email: 'ada@example.com' },
    links: [],
    summary: 'Original summary.',
    skills: [],
    experience: [
      {
        company: 'Acme',
        title: 'SRE',
        start: '2020-01',
        end: 'Present',
        bullets: ['Original bullet.'],
        tech: [],
      },
    ],
    education: [],
    certifications: [],
  },
  changes: [],
  answer_placements: [],
  still_missing: [],
};

describe('presentedResumeText', () => {
  it('writes what the document shows, not the writer’s original', () => {
    // The whole point of the .txt: somebody who corrected a bullet must not get
    // the uncorrected wording in the file they send to an employer.
    const text = presentedResumeText(
      { result: RESUME },
      [
        {
          kind: 'set',
          path: 'experience.0.bullets',
          value: ['Corrected bullet.'],
        },
      ],
      'harvard',
    );
    expect(text).toContain('Corrected bullet.');
    expect(text).not.toContain('Original bullet.');
  });

  it('has nothing to write for a run with no result', () => {
    expect(presentedResumeText({}, [], 'harvard')).toBeNull();
  });
});
