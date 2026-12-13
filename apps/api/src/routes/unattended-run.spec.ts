import { describe, expect, it } from 'vitest';
import { asResumeObject, type RunSummary } from '@resumegraph/core';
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
 * The browser extension's one click (#171): a resume written in the background
 * from the career record, with no interview — and nothing spent when there is
 * no record to write from.
 */
function appWith(llm: FakeLlm) {
  const careerProfileStore = createInMemoryCareerProfileStore();
  const metering = createTestMetering();
  const app = createApp(
    buildDeps({
      llm,
      careerProfileStore,
      runStore: createInMemoryRunStore(),
      meter: metering.meter,
      usageView: metering.usageView,
      owner: () => 'owner-1',
    }),
  );
  return { app, careerProfileStore };
}

const send = (method: string, path: string, body?: unknown) =>
  new Request(`http://x${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

async function savedJob(app: ReturnType<typeof createApp>) {
  const res = await app.request(
    send('POST', '/applications', {
      title: 'Site Reliability Engineer',
      company: 'Globex',
      posting_text: 'SRE at Globex. Kubernetes, on-call, incident reviews.',
      stage: 'saved',
    }),
  );
  return ((await res.json()) as { id: string }).id;
}

describe('a resume written in the background from the career record', () => {
  it('is analyzed and written in one request, linked to the job, and listed as done', async () => {
    const llm = new FakeLlm([sampleJobSpec, sampleGapReport, sampleTailored]);
    const { app, careerProfileStore } = appWith(llm);
    await careerProfileStore.put(
      {
        owner_id: 'owner-1',
        resume: asResumeObject(sampleTailored.resume_object),
        sources: [],
        provenance: [],
        evidence: [],
      },
      0,
    );
    const applicationId = await savedJob(app);

    const res = await app.request(
      send('POST', '/runs/unattended', { application_id: applicationId }),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { run_id: string; status: string };
    expect(body.status).toBe('done');

    const list = (await (
      await app.request(send('GET', '/runs'))
    ).json()) as RunSummary[];
    expect(list.find((r) => r.run_id === body.run_id)).toMatchObject({
      status: 'done',
      unattended: true,
      job_label: 'Site Reliability Engineer · Globex',
    });
    const job = (await (
      await app.request(send('GET', `/applications/${applicationId}`))
    ).json()) as { documents: { kind: string; id: string }[] };
    expect(job.documents).toContainEqual(
      expect.objectContaining({ kind: 'resume', id: body.run_id }),
    );
  });

  it('spends nothing when there is no career record to write from', async () => {
    const llm = new FakeLlm([]);
    const { app } = appWith(llm);
    const applicationId = await savedJob(app);

    const res = await app.request(
      send('POST', '/runs/unattended', { application_id: applicationId }),
    );
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: 'no_resume_source' });
    expect(llm.calls).toHaveLength(0);
    expect(
      (await (await app.request(send('GET', '/runs'))).json()) as unknown[],
    ).toHaveLength(0);
  });
});
