import {
  ValidationError,
  type GapReport,
  type JobSpec,
  type LlmCallOptions,
  type LlmMessage,
  type LlmPort,
  type LlmResult,
  type LlmUsage,
  type TailoredResume,
} from '@resumegraph/core';
import type { z } from 'zod';

export interface FakeResponse {
  /** value the "model" returns (may be intentionally invalid to test repair) */
  value: unknown;
  usage?: LlmUsage;
}

export interface RecordedCall {
  model: string;
  stream: boolean;
  messages: LlmMessage[];
}

/**
 * Deterministic `LlmPort` for tests. Returns queued responses in order and,
 * like a real adapter, validates each against the caller's schema — throwing
 * `ValidationError` on non-conforming output so the pipeline's repair loop can
 * be exercised. Records every call (model tier, streaming, messages).
 */
export class FakeLlm implements LlmPort {
  readonly calls: RecordedCall[] = [];
  private readonly queue: FakeResponse[];

  constructor(responses: FakeResponse[]) {
    this.queue = [...responses];
  }

  async structured<T>(
    schema: z.ZodType<T>,
    messages: LlmMessage[],
    opts: LlmCallOptions,
  ): Promise<LlmResult<T>> {
    this.calls.push({
      model: opts.model,
      stream: Boolean(opts.stream),
      messages,
    });

    if (opts.stream && opts.onDelta) {
      opts.onDelta('drafting ');
      opts.onDelta('resume…');
    }

    const next = this.queue.shift();
    if (!next) throw new Error('FakeLlm: no more responses queued');

    const parsed = schema.safeParse(next.value);
    if (!parsed.success) {
      // Carry the rejected value like the real adapter, so the repair loop can
      // be exercised end to end (it re-prompts with what the model produced).
      throw new ValidationError(
        'fake output failed validation',
        parsed.error.issues,
        next.value,
        next.usage ?? { inputTokens: 5, outputTokens: 7 },
      );
    }
    return {
      value: parsed.data,
      usage: next.usage ?? { inputTokens: 5, outputTokens: 7 },
    };
  }
}

// --- sample domain values shared across specs ---

export const sampleJobSpec: JobSpec = {
  title: 'Site Reliability Engineer',
  company: 'Acme',
  seniority: 'senior',
  requirements: [
    {
      id: 'kubernetes',
      text: 'Operate Kubernetes in production',
      priority: 'must_have',
      keywords: ['Kubernetes', 'K8s'],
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
      resume_proof: 'Ran production Kubernetes clusters',
      question: '',
    },
    {
      requirement_id: 'terraform',
      evidence: 'none',
      resume_proof: '',
      question: 'Have you provisioned infrastructure with Terraform?',
    },
  ],
  roles: [{ company: 'Acme', title: 'SRE', start: '2020-01', end: 'Present' }],
};

export const sampleTailored: TailoredResume = {
  resume_object: {
    name: 'Ada Lovelace',
    contact: { email: 'ada@example.com' },
    links: [],
    summary: 'Site Reliability Engineer who runs Kubernetes with Terraform',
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
  changes: ['surfaced Kubernetes keyword in the lead bullet'],
  answer_placements: [],
  still_missing: ['terraform'],
};
