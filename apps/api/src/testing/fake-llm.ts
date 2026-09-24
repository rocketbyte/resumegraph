import {
  ValidationError,
  type CoverLetter,
  type GapReport,
  type JobSpec,
  type LlmCallOptions,
  type LlmMessage,
  type LlmPort,
  type LlmResult,
  type TailoredResume,
} from '@cvgs/core';
import type { z } from 'zod';

/** Deterministic `LlmPort` for API route tests: queued, schema-validated responses. */
export class FakeLlm implements LlmPort {
  readonly calls: { model: string; stream: boolean }[] = [];
  private readonly queue: unknown[];

  constructor(responses: unknown[]) {
    this.queue = [...responses];
  }

  async structured<T>(
    schema: z.ZodType<T>,
    _messages: LlmMessage[],
    opts: LlmCallOptions,
  ): Promise<LlmResult<T>> {
    this.calls.push({ model: opts.model, stream: Boolean(opts.stream) });
    if (opts.stream && opts.onDelta) {
      opts.onDelta('drafting ');
      opts.onDelta('resume…');
    }
    const next = this.queue.shift();
    const res = schema.safeParse(next);
    if (!res.success) {
      throw new ValidationError('fake output invalid', res.error.issues);
    }
    return { value: res.data, usage: { inputTokens: 5, outputTokens: 7 } };
  }
}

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
