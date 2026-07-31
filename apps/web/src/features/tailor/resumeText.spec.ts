import { describe, expect, it } from 'vitest';
import type { TailoredResume } from '@cvgs/core';
import {
  presentedResumeText,
  resumeFileName,
  resumeToText,
} from './resumeText';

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
});

describe('presentedResumeText', () => {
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
    still_missing: [],
  };

  it('writes what the document shows, not the writer’s original', () => {
    // The whole point of the .txt: somebody who corrected a bullet must not get
    // the uncorrected wording in the file they send to an employer.
    const text = presentedResumeText(
      { result: RESUME },
      [{ path: 'experience.0.bullets', value: ['Corrected bullet.'] }],
      'harvard',
    );
    expect(text).toContain('Corrected bullet.');
    expect(text).not.toContain('Original bullet.');
  });

  it('is the writer’s resume when nothing has been edited', () => {
    const text = presentedResumeText({ result: RESUME }, [], 'harvard');
    expect(text).toContain('Original bullet.');
  });

  it('has nothing to write for a run with no result', () => {
    expect(presentedResumeText({}, [], 'harvard')).toBeNull();
  });

  it('names the file after the candidate', () => {
    expect(resumeFileName(RESUME, 'txt')).toBe('ada-lovelace-resume.txt');
  });
});
