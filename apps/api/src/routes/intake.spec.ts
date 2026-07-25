import type { JobIntakeResponse, ResumeIntakeResponse } from '@cvgs/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import {
  createFakeExtractor,
  createInMemoryFileStore,
} from '../testing/in-memory-file-store.js';
import { FakeLlm } from '../testing/fake-llm.js';
import { createInMemorySourceResumeStore } from '../testing/in-memory-source-resume-store.js';
import type { SourceResume, SourceResumeStore } from '@cvgs/core';

const jsonOf = async <T>(res: Response): Promise<T> => (await res.json()) as T;

function makeApp(
  owner = 'user-1',
  shared: {
    fileStore?: ReturnType<typeof createInMemoryFileStore>;
    sourceResumeStore?: SourceResumeStore;
  } = {},
) {
  const fileStore = shared.fileStore ?? createInMemoryFileStore();
  const sourceResumeStore =
    shared.sourceResumeStore ?? createInMemorySourceResumeStore();
  const app = createApp(
    buildDeps({
      llm: new FakeLlm([]),
      runStore: createInMemoryRunStore(),
      fileStore,
      sourceResumeStore,
      extractor: createFakeExtractor(),
      routing: { writerModel: 'w', analystModel: 'a', extractorModel: 'e' },
      owner: () => owner,
    }),
  );
  return { app, fileStore, sourceResumeStore };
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
  it('accepts pasted text and stores the original under the owner key', async () => {
    const { app, fileStore } = makeApp('user-1');
    const res = await post(app, '/intake/resume', { resume_text: 'MY RESUME' });
    expect(res.status).toBe(200);
    const body = await jsonOf<ResumeIntakeResponse>(res);
    expect(body.resume_text).toBe('MY RESUME');
    expect(body.resume_ref.startsWith('resumes/user-1/')).toBe(true);
    expect(fileStore.keys()).toEqual([body.resume_ref]);
  });

  it('extracts text from a PDF upload', async () => {
    const { app } = makeApp();
    const data = Buffer.from('%PDF-1.4 fake bytes').toString('base64');
    const res = await post(app, '/intake/resume', {
      content_type: 'application/pdf',
      filename: 'cv.pdf',
      data,
    });
    expect(res.status).toBe(200);
    const body = await jsonOf<ResumeIntakeResponse>(res);
    expect(body.resume_text).toBe('EXTRACTED PDF TEXT');
    expect(body.resume_ref).toBeTruthy();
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

  it('scopes storage keys per owner', async () => {
    const a = makeApp('user-A');
    const b = makeApp('user-B');
    const refA = (
      await jsonOf<ResumeIntakeResponse>(
        await post(a.app, '/intake/resume', { resume_text: 'A' }),
      )
    ).resume_ref;
    const refB = (
      await jsonOf<ResumeIntakeResponse>(
        await post(b.app, '/intake/resume', { resume_text: 'B' }),
      )
    ).resume_ref;
    expect(refA.startsWith('resumes/user-A/')).toBe(true);
    expect(refB.startsWith('resumes/user-B/')).toBe(true);
  });
});

describe('source resumes', () => {
  const get = (app: ReturnType<typeof makeApp>['app'], path: string) =>
    app.request(path);

  it('records an accepted upload and reuses it without a second copy', async () => {
    const ctx = makeApp('user-1');
    const uploaded = await jsonOf<ResumeIntakeResponse>(
      await post(ctx.app, '/intake/resume', {
        content_type: 'application/pdf',
        filename: 'Senior Product Designer.pdf',
        data: Buffer.from('%PDF-1.4 fake bytes').toString('base64'),
      }),
    );
    expect(uploaded.resume_id).toBeTruthy();

    const reused = await jsonOf<ResumeIntakeResponse>(
      await post(ctx.app, '/intake/resume', { resume_id: uploaded.resume_id }),
    );
    expect(reused.resume_text).toBe('EXTRACTED PDF TEXT');
    // Same original, no new blob, and no duplicate entry to choose between.
    expect(reused.resume_ref).toBe(uploaded.resume_ref);
    expect(ctx.fileStore.keys()).toEqual([uploaded.resume_ref]);
    expect(await ctx.sourceResumeStore.listByOwner('user-1', 10)).toHaveLength(
      1,
    );
  });

  it("lists the caller's sources newest first, capped by the server", async () => {
    const ctx = makeApp('user-1');
    for (const name of ['first.pdf', 'second.pdf', 'third.pdf', 'fourth.pdf']) {
      await post(ctx.app, '/intake/resume', {
        content_type: 'application/pdf',
        filename: name,
        data: Buffer.from('%PDF').toString('base64'),
      });
    }

    const listed = await jsonOf<SourceResume[]>(
      await get(ctx.app, '/resumes/sources'),
    );
    expect(listed.map((s) => s.filename)).toEqual([
      'fourth.pdf',
      'third.pdf',
      'second.pdf',
    ]);

    // A client asking for more than the maximum gets the maximum, not more.
    const greedy = await jsonOf<SourceResume[]>(
      await get(ctx.app, '/resumes/sources?limit=999'),
    );
    expect(greedy).toHaveLength(4);
  });

  it('returns summaries only — no resume text and no storage key', async () => {
    const ctx = makeApp('user-1');
    await post(ctx.app, '/intake/resume', { resume_text: 'MY RESUME' });
    const [entry] = await jsonOf<Record<string, unknown>[]>(
      await get(ctx.app, '/resumes/sources'),
    );
    expect(Object.keys(entry).sort()).toEqual([
      'content_type',
      'created_at',
      'id',
    ]);
  });

  it("refuses another user's source as not found", async () => {
    const store = createInMemorySourceResumeStore();
    const fileStore = createInMemoryFileStore();
    const a = makeApp('user-A', { sourceResumeStore: store, fileStore });
    const b = makeApp('user-B', { sourceResumeStore: store, fileStore });

    const ofA = await jsonOf<ResumeIntakeResponse>(
      await post(a.app, '/intake/resume', { resume_text: 'A' }),
    );
    expect(
      (await post(b.app, '/intake/resume', { resume_id: ofA.resume_id }))
        .status,
    ).toBe(404);
    expect(
      await jsonOf<SourceResume[]>(await get(b.app, '/resumes/sources')),
    ).toHaveLength(0);
  });

  it('refuses a record whose original is gone rather than failing', async () => {
    const ctx = makeApp('user-1');
    const uploaded = await jsonOf<ResumeIntakeResponse>(
      await post(ctx.app, '/intake/resume', { resume_text: 'MY RESUME' }),
    );
    await ctx.fileStore.delete(uploaded.resume_ref);

    const res = await post(ctx.app, '/intake/resume', {
      resume_id: uploaded.resume_id,
    });
    expect(res.status).toBe(404);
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
