import { describe, expect, it } from 'vitest';
import { shownResume } from './finished-resume.js';
import { TailoredResumeSchema } from './tailoring.js';
import type { ResumePresentation } from '@resumekit/schema';

const written = TailoredResumeSchema.parse({
  resume_object: {
    name: 'Ada Lovelace',
    contact: {},
    summary: 'Keeps systems up.',
    experience: [
      {
        company: 'Acme',
        title: 'SRE',
        start: '2020-01',
        end: 'Present',
        bullets: ['Cut p99 latency 40%'],
      },
    ],
  },
});

const presentation = (
  edits: ResumePresentation['edits'],
): ResumePresentation => ({
  template_id: 'harvard',
  edits,
  updated_at: '2026-09-26T00:00:00Z',
});

describe('shownResume', () => {
  it('is the writer’s resume when nothing was edited', () => {
    const shown = shownResume(written);
    expect(shown.name).toBe('Ada Lovelace');
    expect(shown.experience).toHaveLength(1);
  });

  it('carries what the candidate typed: a contact detail, an added section', () => {
    const shown = shownResume(
      written,
      presentation([
        { kind: 'set', path: 'contact.email', value: 'ada@example.com' },
        {
          kind: 'append',
          ref: 'l1',
          section: 'languages',
          entry: { name: 'Spanish', level: 'fluent' },
          author: 'candidate',
        },
        {
          kind: 'section',
          ref: 'c1',
          heading: 'Volunteering',
          entries: [{ title: 'Code Club', bullets: [] }],
          author: 'candidate',
        },
      ]),
    );

    expect(shown.contact.email).toBe('ada@example.com');
    expect(shown.languages).toEqual([{ name: 'Spanish', level: 'fluent' }]);
    expect(shown.custom_sections.map((s) => s.heading)).toEqual([
      'Volunteering',
    ]);
  });

  it('leaves out what is not finished: an empty addition, a half-typed role, an empty section', () => {
    const shown = shownResume(
      written,
      presentation([
        {
          kind: 'append',
          ref: 'a1',
          section: 'achievements',
          entry: { title: '', description: '' },
          author: 'candidate',
        },
        {
          kind: 'append',
          ref: 'e1',
          section: 'experience',
          entry: {
            company: 'Globex',
            title: '',
            start: '',
            end: '',
            bullets: [],
            tech: [],
          },
          author: 'candidate',
        },
        {
          kind: 'section',
          ref: 'c1',
          heading: 'Publications',
          entries: [],
          author: 'candidate',
        },
      ]),
    );

    expect(shown.achievements).toEqual([]);
    expect(shown.experience.map((e) => e.company)).toEqual(['Acme']);
    expect(shown.custom_sections).toEqual([]);
  });
});
