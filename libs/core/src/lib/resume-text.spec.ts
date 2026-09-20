import { describe, expect, it } from 'vitest';
import type { TailoredResume } from './tailoring.js';
import { asResumeObject } from './resume.js';
import { resumeObjectToText, resumeToText } from './resume-text.js';

/**
 * Moved here from `apps/web` with `career-profile-core` (#39). The assertions
 * are deliberately unchanged: they are the evidence that the relocation moved no
 * bytes, and rewriting one during the move would have removed the only proof.
 */

const tailored: TailoredResume = {
  resume_object: {
    name: 'Ada Lovelace',
    headline: 'Site Reliability Engineer',
    contact: { email: 'ada@example.com', location: 'London' },
    links: [],
    summary: 'Operated resilient infrastructure.',
    skills: [{ category: 'Infra', items: ['Kubernetes', 'Terraform'] }],
    experience: [
      {
        company: 'Acme',
        title: 'SRE',
        start: '2020-01',
        end: 'Present',
        bullets: ['Cut p99 latency 40%'],
        tech: ['Kubernetes'],
      },
    ],
    education: [{ degree: 'BSc CS', school: 'UCL' }],
    certifications: [],
  },
  changes: ['surfaced kubernetes'],
  answer_placements: [],
  still_missing: ['terraform in prod'],
};

describe('resumeToText', () => {
  it('produces single-column ATS-safe text with section headers', () => {
    const text = resumeToText(tailored);
    expect(text).toContain('Ada Lovelace');
    expect(text).toContain('ada@example.com · London');
    expect(text).toContain('SUMMARY');
    expect(text).toContain('SKILLS');
    expect(text).toContain('Infra: Kubernetes, Terraform');
    expect(text).toContain('EXPERIENCE');
    expect(text).toContain('SRE — Acme (2020-01 – Present)');
    expect(text).toContain('- Cut p99 latency 40%');
    expect(text).toContain('EDUCATION');
    expect(text).toContain('BSc CS, UCL');
    // No markup or tables.
    expect(text).not.toMatch(/[<>]/);
  });

  it('serializes the presented resume, not the writer’s original', () => {
    const text = resumeToText(tailored, {
      template_id: 'harvard',
      edits: [{ kind: 'set', path: 'summary', value: 'Corrected summary.' }],
      updated_at: '',
    });
    expect(text).toContain('Corrected summary.');
    expect(text).not.toContain('Operated resilient infrastructure.');
  });
});

describe('resumeObjectToText', () => {
  it('is what resumeToText serializes, given the same object', () => {
    expect(resumeObjectToText(asResumeObject(tailored.resume_object))).toBe(
      resumeToText(tailored),
    );
  });

  it('omits sections the resume does not have', () => {
    const text = resumeObjectToText({
      name: 'Grace Hopper',
      contact: {},
      custom_sections: [],
      section_headings: {},
      achievements: [],
      courses: [],
      passions: [],
      languages: [],
      links: [],
      summary: '',
      skills: [],
      experience: [],
      education: [],
      certifications: [],
    });
    expect(text).toBe('Grace Hopper');
  });
});

describe('a role carries where it was', () => {
  /*
   * Not only a download. Tailoring FROM THE CAREER RECORD serialises it through
   * here and feeds the result to the pipeline (`POST /runs`), so a field
   * missing from this line is a field `gap_analyst` and the writer never learn.
   */
  const withRole = (over: Record<string, unknown>) =>
    resumeObjectToText({
      name: 'Ada Lovelace',
      contact: { email: 'ada@example.com' },
      links: [],
      summary: 'Engineer.',
      skills: [],
      experience: [
        {
          company: 'Acme',
          title: 'SRE',
          start: '2020-01',
          end: 'Present',
          bullets: ['Did it.'],
          tech: [],
          ...over,
        },
      ],
      education: [],
      certifications: [],
    } as never);

  it('states the location beside the employer', () => {
    expect(withRole({ location: 'New York, NY' })).toContain(
      'SRE — Acme, New York, NY (2020-01 – Present)',
    );
  });

  it('punctuates nothing when there is no location', () => {
    /*
     * The trap in joining three parts: a plain join left `SRE — Acme, (2020-01
     * – Present)` for every role without one, which is most of them and a comma
     * in front of a bracket.
     */
    expect(withRole({})).toContain('SRE — Acme (2020-01 – Present)');
    expect(withRole({})).not.toContain(', (');
  });
});
