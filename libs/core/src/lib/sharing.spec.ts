import { describe, expect, it } from 'vitest';
import type { ResumePresentation } from '@resumekit/schema';
import { DEFAULT_SHARE_VISIBILITY, publicCopy } from './sharing.js';
import { TailoredResumeSchema } from './tailoring.js';

const written = TailoredResumeSchema.parse({
  resume_object: {
    name: 'Ada Lovelace',
    contact: {
      email: 'ada@example.com',
      phone: '+44 20 7946 0000',
      location: 'London',
    },
    links: [{ label: 'GitHub', url: 'https://github.com/ada' }],
    summary: 'The original summary.',
    experience: [
      {
        company: 'Acme',
        title: 'SRE',
        start: '2020-01',
        end: 'Present',
        bullets: ['Cut p99 latency 40%'],
      },
      {
        company: 'Hidden Corp',
        title: 'Intern',
        start: '2018-01',
        end: '2019-12',
        bullets: ['Made coffee'],
      },
    ],
  },
});

const presentation = {
  template_id: 'harvard',
  edits: [
    { kind: 'set', path: 'summary', value: 'The rewritten summary.' },
    { kind: 'set', path: 'contact.phone', value: '+44 7700 900000' },
    { kind: 'hide', section: 'experience', base: 1 },
  ],
  photo: 'data:image/webp;base64,UklGRhIAAABXRUJQ',
  updated_at: '2026-10-26T00:00:00Z',
} as ResumePresentation;

const text = (value: unknown) => JSON.stringify(value);

describe('publicCopy', () => {
  it('publishes the resume as the owner sees it, and nothing they removed', () => {
    const copy = text(
      publicCopy(written, presentation, DEFAULT_SHARE_VISIBILITY),
    );
    expect(copy).toContain('The rewritten summary.');
    expect(copy).not.toContain('The original summary.');
    expect(copy).not.toContain('Hidden Corp');
  });

  it('leaves out email, phone, location and the photo by default, and keeps the links', () => {
    const copy = publicCopy(written, presentation, DEFAULT_SHARE_VISIBILITY);
    const all = text(copy);
    for (const withheld of [
      'ada@example.com',
      '7946',
      '900000',
      'London',
      'data:image',
    ]) {
      expect(all).not.toContain(withheld);
    }
    expect(copy.resume.links).toEqual(written.resume_object.links);
  });

  it('shows exactly the details the owner chose', () => {
    const copy = publicCopy(written, presentation, {
      email: true,
      phone: true,
      location: false,
      links: false,
      photo: true,
    });
    expect(copy.resume.contact).toEqual({
      email: 'ada@example.com',
      phone: '+44 7700 900000',
    });
    expect(copy.resume.links).toEqual([]);
    expect(copy.presentation?.photo).toBe(presentation.photo);
  });
});
