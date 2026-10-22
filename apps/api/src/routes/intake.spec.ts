import type {
  JobIntakeResponse,
  ResumeIntakeResponse,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import {
  createFakeExtractor,
  createInMemoryFileStore,
} from '../testing/in-memory-file-store.js';
import { FakeLlm } from '../testing/fake-llm.js';

const jsonOf = async <T>(res: Response): Promise<T> => (await res.json()) as T;

function makeApp(owner = 'user-1') {
  const fileStore = createInMemoryFileStore();
  const app = createApp(
    buildDeps({
      llm: new FakeLlm([]),
      runStore: createInMemoryRunStore(),
      fileStore,
      extractor: createFakeExtractor(),
      routing: { writerModel: 'w', analystModel: 'a', extractorModel: 'e' },
      owner: () => owner,
    }),
  );
  return { app, fileStore };
}

const post = (
  app: ReturnType<typeof makeApp>['app'],
  path: string,
  body: unknown,
) =>
  app.request(path, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });

describe('POST /intake/resume', () => {
  it('returns pasted text and stores nothing', async () => {
    const { app, fileStore } = makeApp('user-1');
    const res = await post(app, '/intake/resume', { resume_text: 'MY RESUME' });
    expect(res.status).toBe(200);
    const body = await jsonOf<ResumeIntakeResponse>(res);
    expect(body).toEqual({ resume_text: 'MY RESUME' });
    expect(fileStore.keys()).toHaveLength(0);
  });

  it('extracts text from a PDF upload without keeping the file', async () => {
    const { app, fileStore } = makeApp();
    const data = Buffer.from('%PDF-1.4 fake bytes').toString('base64');
    const res = await post(app, '/intake/resume', {
      content_type: 'application/pdf',
      filename: 'cv.pdf',
      data,
    });
    expect(res.status).toBe(200);
    const body = await jsonOf<ResumeIntakeResponse>(res);
    expect(body.resume_text).toBe('EXTRACTED PDF TEXT');
    expect(fileStore.keys()).toHaveLength(0);
  });

  it('rejects an unsupported content type', async () => {
    const { app, fileStore } = makeApp();
    const res = await post(app, '/intake/resume', {
      content_type: 'image/png',
      data: Buffer.from('x').toString('base64'),
    });
    expect(res.status).toBe(400);
    expect(fileStore.keys()).toHaveLength(0);
  });
});

describe('POST /intake/job', () => {
  it('returns normalized job text', async () => {
    const { app } = makeApp();
    const body = await jsonOf<JobIntakeResponse>(
      await post(app, '/intake/job', { job_text: '  Senior SRE role  ' }),
    );
    expect(body.job_text).toBe('Senior SRE role');
  });

  it('rejects empty job text', async () => {
    const { app } = makeApp();
    const res = await post(app, '/intake/job', { job_text: '' });
    expect(res.status).toBe(400);
  });
});
