/**
 * The demo résumé, and the two ways to plant it.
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
} from '@cvgs/core';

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

/** The seeded run, as a value — so both dev paths write the same fixture. */
export function demoRun(owner: string): RunRecord {
  const now = new Date().toISOString();
  return {
    run_id: randomUUID(),
    owner_id: owner,
    resume_text: 'Seeded résumé — see apps/api/src/dev/seed-run.ts' as never,
    job_text: 'Seeded job posting — Site Reliability Engineer',
    status: 'done',
    result: {
      resume_object: RESUME as never,
      changes: ['surfaced Kubernetes and Terraform as exact keyword matches'],
      answer_placements: [],
      still_missing: [],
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
