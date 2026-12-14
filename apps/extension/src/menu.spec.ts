import { describe, expect, it, vi } from 'vitest';
import type { ApplicationView } from '@resumegraph/core';
import type { TrackerClient } from './api';
import { MENU, runMenuAction } from './menu';

function deps(start: Awaited<ReturnType<TrackerClient['tailorInBackground']>>) {
  const client = {
    applications: vi.fn(async () => []),
    create: vi.fn(async () => ({ id: 'app-7' }) as ApplicationView),
    tailorInBackground: vi.fn(async () => start),
    runStatus: vi.fn(async () => 'done' as const),
  } as unknown as TrackerClient;
  return {
    client,
    signedIn: async () => true,
    readTab: async () => ({
      url: 'https://www.getonbrd.com/jobs/qa',
      pageTitle: 'QA Automation Engineer at ARKHO | Get on Board',
      selection: 'Diseñar pruebas E2E.\nPlaywright y Postman.',
    }),
    openTab: vi.fn(),
    mark: vi.fn(),
    ready: vi.fn(async () => undefined),
    remember: vi.fn(async () => undefined),
    sleep: async () => undefined,
    appUrl: 'https://app.example.com',
    extensionId: 'ext-1',
  };
}

describe('right-clicking selected text', () => {
  it('saves the selected posting as a job and writes the resume in the background', async () => {
    const d = deps({ kind: 'ready', runId: 'run-9' });
    await runMenuAction(MENU.tailor, 'ignored', '', '', d);

    expect(d.client.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'QA Automation Engineer',
        company: 'ARKHO',
        posting_text: 'Diseñar pruebas E2E.\nPlaywright y Postman.',
        stage: 'saved',
      }),
    );
    expect(d.client.tailorInBackground).toHaveBeenCalledWith('app-7');
    /* Written while they browse: a check on the icon, no tab thrown at them. */
    expect(d.ready).toHaveBeenCalledWith('run-9');
    expect(d.mark).toHaveBeenLastCalledWith('done');
    expect(d.openTab).not.toHaveBeenCalled();
  });

  it('says in the popup that a global resume is needed, and spends nothing', async () => {
    const d = deps({ kind: 'noResume' });
    await runMenuAction(MENU.tailor, '', '', '', d);
    /* No tab thrown at them: the popup explains and offers the app. */
    expect(d.openTab).not.toHaveBeenCalled();
    expect(d.mark).toHaveBeenLastCalledWith('attention');
    expect(d.remember).toHaveBeenLastCalledWith(
      expect.objectContaining({ reason: 'noResume', applicationId: 'app-7' }),
    );
    expect(d.ready).not.toHaveBeenCalled();
  });

  it('keeps a failed tailoring so the popup can say so and try it again', async () => {
    const d = deps({ kind: 'failed' });
    await runMenuAction(MENU.tailor, 'sel', 'https://x.test/job', 'Job', d);
    expect(d.mark).toHaveBeenLastCalledWith('failed');
    expect(d.remember).toHaveBeenLastCalledWith(
      expect.objectContaining({
        action: MENU.tailor,
        raw: expect.objectContaining({
          url: 'https://www.getonbrd.com/jobs/qa',
        }),
      }),
    );
  });
});
