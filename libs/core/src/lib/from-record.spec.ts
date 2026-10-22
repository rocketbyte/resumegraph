import { describe, expect, it } from 'vitest';
import { carryFromRecord, presentationFromRecord } from './from-record.js';
import { shownResume } from './finished-resume.js';
import { ResumeObjectSchema } from '@resumekit/schema';
import { TailoredResumeSchema } from './tailoring.js';

const record = ResumeObjectSchema.parse({
  name: 'Ada Lovelace',
  contact: {
    email: 'ada@example.com',
    phone: '+1 555 0100',
    location: 'London',
  },
  links: [
    { label: 'GitHub', url: 'https://github.com/ada' },
    { label: 'Site', url: 'https://ada.dev' },
  ],
  summary: 'Record summary.',
  experience: [],
  achievements: [{ title: 'Turing Award', description: 'For engines.' }],
  courses: [{ title: 'Distributed Systems', description: 'MIT 6.824.' }],
  passions: [{ title: 'Chess', description: 'Club player.' }],
  languages: [{ name: 'Spanish', level: 'fluent' }],
  custom_sections: [
    {
      id: 's1',
      heading: 'Volunteering',
      author: 'candidate',
      entries: [{ title: 'Code Club', bullets: ['Weekly'] }],
    },
  ],
  section_headings: { experience: 'Career' },
});

const written = TailoredResumeSchema.parse({
  resume_object: {
    name: 'Ada Lovelace',
    contact: { email: 'ada@example.com' },
    links: [{ label: 'GitHub', url: 'github.com/ada/' }],
    headline: 'Senior SRE',
    summary: 'Tailored summary.',
    experience: [],
  },
});

describe('carryFromRecord', () => {
  it('fills contact details and links the writer left out, keeping its own', () => {
    const { result } = carryFromRecord(record, written);
    expect(result.resume_object.contact).toEqual({
      email: 'ada@example.com',
      phone: '+1 555 0100',
      location: 'London',
    });
    expect(result.resume_object.links.map((l) => l.url)).toEqual([
      'github.com/ada/',
      'https://ada.dev',
    ]);
  });

  it('leaves what the writer tailored as written', () => {
    const { result } = carryFromRecord(record, written);
    expect(result.resume_object.summary).toBe('Tailored summary.');
    expect(result.resume_object.headline).toBe('Senior SRE');
  });

  it('brings every candidate-only section onto the page, as editable additions', () => {
    const { result, edits } = carryFromRecord(record, written);
    const shown = shownResume(
      result,
      presentationFromRecord(edits, new Date('2026-09-26T00:00:00Z')),
    );

    expect(shown.achievements).toEqual(record.achievements);
    expect(shown.courses).toEqual(record.courses);
    expect(shown.passions).toEqual(record.passions);
    expect(shown.languages).toEqual(record.languages);
    expect(shown.custom_sections.map((s) => s.heading)).toEqual([
      'Volunteering',
    ]);
    expect(shown.section_headings).toEqual({ experience: 'Career' });
  });

  it('adds nothing for a record with no such sections', () => {
    const bare = ResumeObjectSchema.parse({
      name: 'Ada Lovelace',
      contact: {},
      summary: '',
      experience: [],
    });
    expect(carryFromRecord(bare, written).edits).toEqual([]);
  });
});
