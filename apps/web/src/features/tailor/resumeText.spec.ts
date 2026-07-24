import { describe, expect, it } from 'vitest';
import type { TailoredResume } from '@cvgs/core';
import { resumeToText } from './resumeText';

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
