/**
 * The demo resume, and the two ways to plant it.
 *
 * Deliberately separate from `seed-run.ts`: that file is a COMMAND and runs on
 * import, so a dev server importing it to seed its own memory stores would also
 * fire the Firestore CLI and print a refusal. A module that is imported must not
 * do anything on import.
 */
import { randomUUID } from 'node:crypto';
import {
  DEFAULT_TEMPLATE_ID,
  type RunRecord,
  type RunStore,
  type SubscriptionStore,
} from '@resumegraph/core';

/** Whoever the SPA signs in as locally — matches `VITE_DEV_OWNER`. */
export const DEFAULT_SEED_OWNER = process.env['CVGS_SEED_OWNER'] ?? 'dev-user';

export const RESUME = {
  name: 'Ada Lovelace',
  headline: 'Site Reliability Engineer',
  contact: {
    email: 'ada@example.com',
    phone: '+44 20 7946 0100',
    location: 'London, UK',
  },
  links: [{ label: 'GitHub', url: 'https://github.com/example' }],
  summary:
    'Site Reliability Engineer with nine years operating large distributed ' +
    'systems. Focused on latency, availability and the cost of running them.',
  skills: [
    {
      category: 'Infrastructure',
      items: ['Kubernetes', 'Terraform', 'AWS', 'Prometheus'],
    },
    { category: 'Languages', items: ['Go', 'TypeScript', 'Python'] },
  ],
  experience: [
    {
      company: 'Northwind Systems',
      title: 'Staff Site Reliability Engineer',
      start: '2021-03',
      end: 'Present',
      location: 'London, UK',
      bullets: [
        'Operated production Kubernetes clusters serving 40M requests a day at 99.98% availability.',
        'Cut p99 latency 38% by reworking the connection pool and the retry budget.',
        'Reduced monthly infrastructure spend by $180K through right-sizing and committed use.',
        'Led the on-call rotation for a team of nine, halving pages per week.',
      ],
      tech: ['Kubernetes', 'Go', 'Terraform', 'Prometheus'],
    },
    {
      company: 'Harbour Analytics',
      title: 'Site Reliability Engineer',
      start: '2018-01',
      end: '2021-02',
      location: 'Manchester, UK',
      bullets: [
        'Migrated 40 services from VMs to Kubernetes with no customer-visible downtime.',
        'Built the incident review process now used by four engineering teams.',
        'Automated certificate rotation, removing the most common cause of outages.',
      ],
      tech: ['Kubernetes', 'Python', 'AWS'],
    },
  ],
  education: [
    {
      school: 'University of Manchester',
      degree: 'BSc Computer Science',
      start: '2014-09',
      end: '2017-06',
    },
  ],
  certifications: ['Certified Kubernetes Administrator (2022)'],
};

/**
 * The posting the seeded run was tailored against.
 *
 * Written the way a real one arrives: hard-wrapped prose, labelled sections with
 * no blank line under them, and mixed bullet markers. That shape is the point —
 * a one-line placeholder exercises none of the block parsing, and the posting
 * view would look finished in dev while mangling the first real posting it met.
 */
export const JOB_TEXT = `Site Reliability Engineer — Acme Health

We are looking for a Site Reliability Engineer to join a small platform
team. You will own the reliability of a payments platform serving four
million patients, and you will do it alongside the engineers who build on it.

What you'll be doing:
- Operating Kubernetes in production, including upgrades and capacity planning
- Managing infrastructure as code with Terraform across three environments
- Owning the on-call rotation and the incident review that follows
- Driving down p99 latency on the services that matter most

Requirements:
* Five or more years in an SRE or platform role
* Deep experience with Kubernetes and a major cloud provider (AWS preferred)
* Terraform, or a comparable infrastructure-as-code tool
* Strong Go or Python; you should be comfortable reading either
* Experience with Prometheus and Grafana

Nice to have:
- Exposure to healthcare compliance (HIPAA, SOC 2)
- Experience running a service mesh

To apply, send a CV to careers@example.com. We review every application.`;

/**
 * What `job_analyst` made of {@link JOB_TEXT}, and what `gap_analyst` found.
 *
 * Seeded rather than derived so the demo run carries a requirement audit without
 * a model call. Deliberately MIXED — some strong, some not, and one gap left
 * unanswered — so the posting view shows both of its marks and the coverage
 * figure is not a trivially full one.
 */
const JOB_SPEC: RunRecord['job_spec'] = {
  title: 'Site Reliability Engineer',
  company: 'Acme Health',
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
      text: 'Manage infrastructure as code with Terraform',
      priority: 'must_have',
      keywords: ['Terraform', 'infrastructure as code'],
    },
    {
      id: 'cloud',
      text: 'Experience with a major cloud provider',
      priority: 'must_have',
      keywords: ['AWS'],
    },
    {
      id: 'observability',
      text: 'Instrument services with Prometheus and Grafana',
      priority: 'nice_to_have',
      keywords: ['Prometheus', 'Grafana'],
    },
    {
      id: 'service-mesh',
      text: 'Experience running a service mesh',
      priority: 'nice_to_have',
      keywords: ['service mesh'],
    },
  ],
  role_profile: {
    field: 'Site reliability engineering',
    success_measures: ['uptime', 'p99 latency', 'incident count'],
  },
};

const GAP_REPORT: RunRecord['gap_report'] = {
  match_score: 62,
  verdict: 'A strong operational fit with gaps around observability tooling.',
  matches: [
    {
      requirement_id: 'kubernetes',
      evidence: 'strong',
      resume_proof: 'Operated production Kubernetes clusters',
      question: '',
    },
    {
      requirement_id: 'terraform',
      evidence: 'strong',
      resume_proof: 'Managed infrastructure with Terraform',
      question: '',
    },
    {
      requirement_id: 'cloud',
      evidence: 'partial',
      resume_proof: '',
      question: 'Which cloud providers have you run production workloads on?',
    },
    {
      requirement_id: 'observability',
      evidence: 'none',
      resume_proof: '',
      question: 'Have you instrumented services with Prometheus or Grafana?',
    },
    {
      requirement_id: 'service-mesh',
      evidence: 'none',
      resume_proof: '',
      question: 'Have you run a service mesh in production?',
    },
  ],
  roles: RESUME.experience.map(({ company, title, start, end }) => ({
    company,
    title,
    start,
    end,
  })),
};

/** The seeded run, as a value — so both dev paths write the same fixture. */
export function demoRun(owner: string): RunRecord {
  const now = new Date().toISOString();
  return {
    run_id: randomUUID(),
    owner_id: owner,
    resume_text: 'Seeded resume — see apps/api/src/dev/seed-run.ts' as never,
    job_text: JOB_TEXT,
    job_spec: JOB_SPEC,
    gap_report: GAP_REPORT,
    /* `cloud` answered and grounded; the other two left open, so the seeded
       run shows a covered mark, a gap mark, and a coverage count below full. */
    answers: [
      {
        requirement_id: 'cloud',
        answer: 'Ran production workloads on AWS for six years.' as never,
        question: 'Which cloud providers have you run production workloads on?',
      },
    ],
    status: 'done',
    result: {
      resume_object: RESUME as never,
      changes: ['surfaced Kubernetes and Terraform as exact keyword matches'],
      answer_placements: [],
      still_missing: [
        'Instrument services with Prometheus and Grafana',
        'Experience running a service mesh',
      ],
    },
    presentation: {
      template_id: DEFAULT_TEMPLATE_ID,
      edits: [],
      updated_at: now,
    },
    created_at: now,
    updated_at: now,
  };
}

/**
 * Seed the in-memory stores of a running dev server.
 *
 * The counterpart to the CLI below, for `CVGS_STORE=memory` — where the stores
 * live in the server's own process and no external command can reach them.
 */
export async function seedDemo(
  runs: RunStore,
  subscriptions: SubscriptionStore,
  owner = DEFAULT_SEED_OWNER,
): Promise<string> {
  const run = demoRun(owner);
  const created = await runs.create({
    owner_id: owner,
    resume_text: run.resume_text,
    job_text: run.job_text,
  });
  await runs.update(created.run_id, owner, {
    status: 'done',
    job_spec: run.job_spec,
    gap_report: run.gap_report,
    answers: run.answers,
    result: run.result,
    presentation: run.presentation,
  });
  await subscriptions.upsert({
    uid: owner,
    plan: 'pro',
    provider: 'seed',
    provider_subscription_id: `seed-${owner}`,
    status: 'active',
    cancel_at_period_end: false,
    current_period_end: new Date(Date.now() + 30 * 864e5).toISOString(),
    updated_at: new Date().toISOString(),
  });
  return created.run_id;
}

/** The pro subscription that grants `template_export`, as a value. */
export function demoSubscription(owner: string) {
  return {
    uid: owner,
    plan: 'pro' as const,
    provider: 'seed',
    provider_subscription_id: `seed-${owner}`,
    status: 'active' as const,
    cancel_at_period_end: false,
    current_period_end: new Date(Date.now() + 30 * 864e5).toISOString(),
    updated_at: new Date().toISOString(),
  };
}
