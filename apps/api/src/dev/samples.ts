import type {
  CoverLetter,
  GapReport,
  JobSpec,
  TailoredResume,
} from '@resumegraph/core';

/**
 * Canned model outputs, one per schema the product asks for. Used by the route
 * tests' fake and by the load-test model (`production-capacity`, #98), so both
 * exercise the same valid shapes.
 */

export const sampleJobSpec: JobSpec = {
  title: 'Site Reliability Engineer',
  company: 'Acme',
  seniority: 'senior',
  requirements: [
    {
      id: 'kubernetes',
      text: 'Operate Kubernetes in production',
      priority: 'must_have',
      keywords: ['Kubernetes'],
    },
    {
      id: 'terraform',
      text: 'Manage infrastructure with Terraform',
      priority: 'must_have',
      keywords: ['Terraform'],
    },
  ],
  role_profile: {
    field: 'Site reliability engineering',
    success_measures: ['uptime', 'p99 latency', 'incident count'],
  },
};

export const sampleGapReport: GapReport = {
  match_score: 55,
  verdict: 'partial fit',
  matches: [
    {
      requirement_id: 'kubernetes',
      evidence: 'strong',
      resume_proof: 'Ran production Kubernetes',
      question: '',
    },
    {
      requirement_id: 'terraform',
      evidence: 'none',
      resume_proof: '',
      question: 'Have you used Terraform?',
    },
  ],
  roles: [{ company: 'Acme', title: 'SRE', start: '2020-01', end: 'Present' }],
};

export const sampleTailored: TailoredResume = {
  resume_object: {
    name: 'Ada Lovelace',
    contact: { email: 'ada@example.com' },
    links: [],
    summary: 'Site Reliability Engineer',
    skills: [{ category: 'Infrastructure', items: ['Kubernetes'] }],
    experience: [
      {
        company: 'Acme',
        title: 'SRE',
        start: '2020-01',
        end: 'Present',
        bullets: ['Operated production Kubernetes clusters'],
        tech: ['Kubernetes'],
      },
    ],
    education: [],
    certifications: [],
  },
  changes: ['surfaced Kubernetes keyword'],
  answer_placements: [],
  still_missing: ['terraform'],
};

export const sampleCoverLetter: CoverLetter = {
  recipient: 'Hiring Team',
  greeting: 'Dear Hiring Team,',
  paragraphs: [
    'I operated production Kubernetes clusters at Acme and would bring that ' +
      'experience to your SRE role.',
  ],
  closing: 'Sincerely,',
  signature: 'Ada Lovelace',
  still_missing: ['terraform'],
};
