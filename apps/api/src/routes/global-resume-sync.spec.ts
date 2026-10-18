import { describe, expect, it } from 'vitest';
import {
  asResumeObject,
  type CareerProfile,
  type MergeProposal,
  type ResumeObject,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryCareerProfileStore } from '../testing/in-memory-career-profile-store.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import {
  FakeLlm,
  sampleGapReport,
  sampleJobSpec,
  sampleTailored,
} from '../testing/fake-llm.js';

/*
 * The global resume (career record) and the resumes written from it stay in
 * step, both ways: adding a resume carries everything its owner put in it, and
 * a resume written from the record keeps what the writer cannot express.
 */

function appWith(llm = new FakeLlm([])) {
  const careerProfileStore = createInMemoryCareerProfileStore();
  const runStore = createInMemoryRunStore();
  const metering = createTestMetering();
  const app = createApp(
    buildDeps({
      llm,
      careerProfileStore,
      runStore,
      meter: metering.meter,
      usageView: metering.usageView,
      owner: () => 'owner-1',
    }),
  );
  return { app, careerProfileStore, runStore };
}

const post = (path: string, body: unknown) =>
  new Request(`http://x${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

async function seed(
  store: ReturnType<typeof createInMemoryCareerProfileStore>,
  resume: ResumeObject,
): Promise<CareerProfile> {
  const result = await store.put(
    { owner_id: 'owner-1', resume, sources: [], provenance: [], evidence: [] },
    0,
  );
  if (!result.ok) throw new Error('seed failed');
  return result.profile;
}

describe('adding a resume to the global resume', () => {
  async function editedRun(
    runStore: ReturnType<typeof createInMemoryRunStore>,
    email: string,
  ) {
    const run = await runStore.create({
      owner_id: 'owner-1',
      resume_text: 'x',
      job_text: 'y',
    });
    await runStore.update(run.run_id, 'owner-1', {
      status: 'done',
      result: {
        ...sampleTailored,
        resume_object: { ...sampleTailored.resume_object, contact: { email } },
      },
      // What the candidate did in the editor.
      presentation: {
        template_id: 'harvard',
        updated_at: '2026-09-26T00:00:00Z',
        edits: [
          { kind: 'set', path: 'contact.phone', value: '+1 555 0100' },
          {
            kind: 'append',
            ref: 'l1',
            section: 'languages',
            entry: { name: 'Spanish', level: 'fluent' },
            author: 'candidate',
          },
          {
            kind: 'section',
            ref: 'c1',
            heading: 'Volunteering',
            entries: [{ title: 'Code Club', bullets: [] }],
            author: 'candidate',
          },
        ],
      },
    });
    return run.run_id;
  }

  it('carries what the candidate typed in the editor, and says how much', async () => {
    const { app, careerProfileStore, runStore } = appWith();
    await seed(careerProfileStore, {
      ...asResumeObject(sampleTailored.resume_object),
      contact: {},
    });
    const runId = await editedRun(runStore, 'ada@example.com');

    const proposal = (await (
      await app.request(post('/career-profile/sources', { run_id: runId }))
    ).json()) as MergeProposal;
    // Email, phone, a language and a section.
    expect(proposal.summary.new_details).toBe(4);
    expect(proposal.conflicts).toEqual([]);

    const applied = await app.request(
      post(`/career-profile/merges/${proposal.merge_id}/apply`, {
        resolutions: [],
      }),
    );
    expect(applied.status).toBe(200);
    const record = (await careerProfileStore.get('owner-1'))?.resume;
    expect(record?.contact).toEqual({
      email: 'ada@example.com',
      phone: '+1 555 0100',
    });
    expect(record?.languages).toEqual([{ name: 'Spanish', level: 'fluent' }]);
    expect(record?.custom_sections.map((s) => s.heading)).toEqual([
      'Volunteering',
    ]);
  });

  it('asks which email is current when the two differ, and applies the answer', async () => {
    const { app, careerProfileStore, runStore } = appWith();
    await seed(
      careerProfileStore,
      asResumeObject(sampleTailored.resume_object),
    );
    const runId = await editedRun(runStore, 'ada@new.dev');

    const proposal = (await (
      await app.request(post('/career-profile/sources', { run_id: runId }))
    ).json()) as MergeProposal;
    expect(proposal.conflicts).toContainEqual(
      expect.objectContaining({
        existing: 'profile',
        field: 'email',
        existing_value: 'ada@example.com',
        incoming_value: 'ada@new.dev',
      }),
    );

    await app.request(
      post(`/career-profile/merges/${proposal.merge_id}/apply`, {
        resolutions: [
          { existing: 'profile', field: 'email', keep: 'incoming' },
        ],
      }),
    );
    expect(
      (await careerProfileStore.get('owner-1'))?.resume.contact.email,
    ).toBe('ada@new.dev');
  });

  it('starts the record from the edited resume when there is none', async () => {
    const { app, careerProfileStore, runStore } = appWith();
    const runId = await editedRun(runStore, 'ada@example.com');

    const res = await app.request(
      post('/career-profile/sources', { run_id: runId }),
    );

    expect(res.status).toBe(201);
    const record = (await careerProfileStore.get('owner-1'))?.resume;
    expect(record?.contact.phone).toBe('+1 555 0100');
    expect(record?.languages).toHaveLength(1);
  });
});

describe('a resume written from the global resume', () => {
  it('keeps the record’s contact details, links and own sections', async () => {
    const llm = new FakeLlm([
      sampleJobSpec,
      sampleGapReport,
      // The writer drops the phone and the link, and cannot express sections.
      {
        ...sampleTailored,
        resume_object: {
          ...sampleTailored.resume_object,
          contact: { email: 'ada@example.com' },
          links: [],
        },
      },
    ]);
    const { app, careerProfileStore, runStore } = appWith(llm);
    await seed(careerProfileStore, {
      ...asResumeObject(sampleTailored.resume_object),
      contact: { email: 'ada@example.com', phone: '+1 555 0100' },
      links: [{ label: 'GitHub', url: 'https://github.com/ada' }],
      languages: [{ name: 'Spanish', level: 'fluent' }],
      achievements: [{ title: 'Turing Award', description: 'For engines.' }],
    });

    const created = (await (
      await app.request(post('/runs', { job_text: 'SRE at Globex' }))
    ).json()) as { run_id: string };
    await (
      await app.request(
        post(`/runs/${created.run_id}/answers`, { answers: [] }),
      )
    ).text();

    const run = await runStore.get(created.run_id, 'owner-1');
    expect(run?.resume_source).toBe('career_profile');
    expect(run?.result?.resume_object.contact.phone).toBe('+1 555 0100');
    expect(run?.result?.resume_object.links.map((l) => l.url)).toEqual([
      'https://github.com/ada',
    ]);
    expect(run?.presentation?.edits).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'append', section: 'languages' }),
        expect.objectContaining({ kind: 'append', section: 'achievements' }),
      ]),
    );
  });

  it('leaves a resume written from a supplied document alone', async () => {
    const llm = new FakeLlm([sampleJobSpec, sampleGapReport, sampleTailored]);
    const { app, careerProfileStore, runStore } = appWith(llm);
    await seed(careerProfileStore, {
      ...asResumeObject(sampleTailored.resume_object),
      contact: { email: 'ada@example.com', phone: '+1 555 0100' },
      languages: [{ name: 'Spanish', level: 'fluent' }],
    });

    const created = (await (
      await app.request(
        post('/runs', {
          resume_text: 'RESUME — SRE at Acme Corp (2020-01 – Present)',
          job_text: 'SRE at Globex',
        }),
      )
    ).json()) as { run_id: string };
    await (
      await app.request(
        post(`/runs/${created.run_id}/answers`, { answers: [] }),
      )
    ).text();

    const run = await runStore.get(created.run_id, 'owner-1');
    expect(run?.resume_source).toBeUndefined();
    expect(run?.result?.resume_object.contact.phone).toBeUndefined();
    expect(run?.presentation).toBeUndefined();
  });
});
