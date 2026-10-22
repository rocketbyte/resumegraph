import { describe, expect, it } from 'vitest';
import type { ResumeObject } from '@resumekit/schema';
import {
  CareerProfileSchema,
  MANUAL_SOURCE_ID,
  ProvenanceSchema,
  PutCareerProfileRequestSchema,
  careerProfileHasContent,
  evidenceFor,
  sourcesFor,
  withManualEdit,
  type CareerProfile,
} from './career-profile.js';

const RESUME: ResumeObject = {
  name: 'Ada Lovelace',
  contact: { email: 'ada@example.com' },
  links: [],
  custom_sections: [],
  section_headings: {},
  achievements: [],
  courses: [],
  passions: [],
  languages: [],
  summary: 'Operated resilient infrastructure.',
  skills: [],
  experience: [
    {
      company: 'Acme',
      title: 'SRE',
      start: '2020-01',
      end: 'Present',
      bullets: ['Cut p99 latency 40%'],
      tech: [],
    },
  ],
  education: [],
  certifications: [],
};

function profile(over: Partial<CareerProfile> = {}): CareerProfile {
  return CareerProfileSchema.parse({
    owner_id: 'owner-1',
    version: 1,
    resume: RESUME,
    created_at: '2026-08-01T00:00:00.000Z',
    updated_at: '2026-08-01T00:00:00.000Z',
    ...over,
  });
}

describe('the career record', () => {
  it('holds a resume of any length — length is a rule about a document, not the type', () => {
    const roles = Array.from({ length: 40 }, (_, i) => ({
      company: `Employer ${i}`,
      title: 'Engineer',
      start: '2000-01',
      end: '2001-01',
      bullets: Array.from({ length: 8 }, (_, b) => `Did thing ${b}`),
      tech: [],
    }));
    const big = profile({ resume: { ...RESUME, experience: roles } });
    expect(big.resume.experience).toHaveLength(40);
  });

  it('refuses a version below one — a record that exists has been written', () => {
    expect(() => profile({ version: 0 })).toThrow();
  });

  it('defaults its lists so an absent field is not an absent record', () => {
    const p = profile();
    expect(p.sources).toEqual([]);
    expect(p.provenance).toEqual([]);
    expect(p.evidence).toEqual([]);
  });
});

describe('provenance', () => {
  it('refuses two attributions of one field', () => {
    expect(() =>
      ProvenanceSchema.parse([
        { path: 'summary', source_ids: ['a'] },
        { path: 'summary', source_ids: ['b'] },
      ]),
    ).toThrow();
  });

  it('refuses an attribution supported by nothing', () => {
    expect(() =>
      ProvenanceSchema.parse([{ path: 'summary', source_ids: [] }]),
    ).toThrow();
  });

  it('refuses a path that does not address the resume', () => {
    expect(() =>
      ProvenanceSchema.parse([{ path: '__proto__', source_ids: ['a'] }]),
    ).toThrow();
  });

  it('resolves what supports a field, and nothing for one nobody attributed', () => {
    const p = profile({
      provenance: [{ path: 'summary', source_ids: ['src-1', 'src-2'] }],
    });
    expect(sourcesFor(p, 'summary')).toEqual(['src-1', 'src-2']);
    expect(sourcesFor(p, 'experience.0.bullets')).toEqual([]);
  });
});

describe('withManualEdit', () => {
  it('drops the previous attribution rather than adding to it', () => {
    // Once the owner has retyped the line, the uploaded document no longer
    // contains what the field says. Keeping the old source would make the
    // record assert something no source supports.
    const p = withManualEdit(
      profile({ provenance: [{ path: 'summary', source_ids: ['upload-1'] }] }),
      'summary',
    );
    expect(sourcesFor(p, 'summary')).toEqual([MANUAL_SOURCE_ID]);
  });

  it('leaves other fields alone', () => {
    const p = withManualEdit(
      profile({
        provenance: [
          { path: 'summary', source_ids: ['upload-1'] },
          { path: 'experience.0.bullets', source_ids: ['upload-1'] },
        ],
      }),
      'summary',
    );
    expect(sourcesFor(p, 'experience.0.bullets')).toEqual(['upload-1']);
  });

  it('attributes a field nobody had attributed before', () => {
    expect(sourcesFor(withManualEdit(profile(), 'summary'), 'summary')).toEqual(
      [MANUAL_SOURCE_ID],
    );
  });
});

describe('evidence', () => {
  const captured = {
    id: 'ev-1',
    question: 'Tell me about your Kubernetes experience.',
    answer: '  I ran the migration across four services over six months.\n',
    run_id: 'run-1',
    captured_at: '2026-08-01T00:00:00.000Z',
  };

  it('round-trips an answer byte for byte — whitespace included', () => {
    // "Stored exactly as typed" is the requirement. A schema that trimmed would
    // be a schema that quietly edited testimony.
    const p = profile({ evidence: [captured] });
    expect(p.evidence[0].answer).toBe(captured.answer);
  });

  it('is addressable by the run that collected it', () => {
    const p = profile({
      evidence: [captured, { ...captured, id: 'ev-2', run_id: 'run-2' }],
    });
    expect(evidenceFor(p, 'run-1').map((e) => e.id)).toEqual(['ev-1']);
  });

  it('is not a field of the resume', () => {
    const p = profile({ evidence: [captured] });
    expect(JSON.stringify(p.resume)).not.toContain('four services');
  });
});

describe('careerProfileHasContent', () => {
  it('is false for a record that is a name and nothing else', () => {
    expect(
      careerProfileHasContent(
        profile({
          resume: {
            ...RESUME,
            summary: '',
            experience: [],
            skills: [],
            education: [],
            certifications: [],
          },
        }),
      ),
    ).toBe(false);
  });

  it('is false when the summary is only whitespace', () => {
    expect(
      careerProfileHasContent(
        profile({
          resume: { ...RESUME, summary: '   ', experience: [] },
        }),
      ),
    ).toBe(false);
  });

  it('is true once there is anything a tailoring could draw on', () => {
    expect(careerProfileHasContent(profile())).toBe(true);
  });
});

describe('the write request', () => {
  it('carries the version it was based on', () => {
    const parsed = PutCareerProfileRequestSchema.parse({
      base_version: 3,
      resume: RESUME,
    });
    expect(parsed.base_version).toBe(3);
  });

  it('has no field through which a caller could set the version or the owner', () => {
    const parsed = PutCareerProfileRequestSchema.parse({
      base_version: 0,
      resume: RESUME,
      version: 99,
      owner_id: 'somebody-else',
    });
    expect(parsed).not.toHaveProperty('version');
    expect(parsed).not.toHaveProperty('owner_id');
  });
});
