import { describe, expect, it } from 'vitest';
import type { ResumeObject, ResumePresentation } from '@resumekit/schema';
import { redactContact } from './sharing.js';

const resume = {
  name: 'Ada Lovelace',
  contact: {
    email: 'ada@example.com',
    phone: '+44 20 7946 0000',
    location: 'London',
  },
  links: [{ label: 'GitHub', url: 'https://github.com/ada' }],
  summary: 'Keeps systems up.',
  skills: [],
  experience: [],
  education: [],
} as unknown as ResumeObject;

const presentation: ResumePresentation = {
  template_id: 'harvard',
  edits: [
    { kind: 'set', path: 'contact.phone', value: '+44 7700 900000' },
    { kind: 'set', path: 'summary', value: 'Runs reliable systems.' },
  ],
  updated_at: '2026-10-26T00:00:00Z',
} as ResumePresentation;

const text = (value: unknown) => JSON.stringify(value);

describe('redactContact', () => {
  it('leaves out email, phone and location, from the resume and from the edits', () => {
    const shared = redactContact(resume, presentation, false);
    const all = text(shared);
    expect(all).not.toContain('ada@example.com');
    expect(all).not.toContain('7946');
    expect(all).not.toContain('900000');
    expect(all).not.toContain('London');
  });

  it('keeps the links and every other edit', () => {
    const shared = redactContact(resume, presentation, false);
    expect(shared.resume.links).toEqual(resume.links);
    expect(shared.presentation?.edits).toEqual([
      { kind: 'set', path: 'summary', value: 'Runs reliable systems.' },
    ]);
  });

  it('publishes the contact details as designed when the owner shows them', () => {
    const shared = redactContact(resume, presentation, true);
    expect(shared.resume.contact).toEqual(resume.contact);
    expect(shared.presentation).toEqual(presentation);
  });
});
