import { describe, expect, it, vi } from 'vitest';
import type { ApplicationView } from '@resumegraph/core';
import type { TrackerClient } from './api';
import { MENU, runMenuAction } from './menu';

function deps(start: Awaited<ReturnType<TrackerClient['startTailoring']>>) {
  const client = {
    applications: vi.fn(async () => []),
    create: vi.fn(async () => ({ id: 'app-7' }) as ApplicationView),
    startTailoring: vi.fn(async () => start),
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
    appUrl: 'https://app.example.com',
    extensionId: 'ext-1',
  };
}

describe('right-clicking selected text', () => {
  it('saves the selected posting as a job, tailors to it, and opens its questions', async () => {
    const d = deps({ kind: 'started', runId: 'run-9' });
    await runMenuAction(MENU.tailor, 'ignored', '', '', d);

    expect(d.client.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'QA Automation Engineer',
        company: 'ARKHO',
        posting_text: 'Diseñar pruebas E2E.\nPlaywright y Postman.',
        stage: 'saved',
      }),
    );
    expect(d.client.startTailoring).toHaveBeenCalledWith(
      'app-7',
      'Diseñar pruebas E2E.\nPlaywright y Postman.',
    );
    expect(d.openTab).toHaveBeenCalledWith(
      'https://app.example.com/resumes/run-9/interview',
    );
  });

  it('opens tailoring on the saved job when there is nothing to tailor from or no tailorings left', async () => {
    const d = deps({ kind: 'quota' });
    await runMenuAction(MENU.tailor, '', '', '', d);
    expect(d.openTab).toHaveBeenCalledWith(
      'https://app.example.com/resumes/new?application=app-7',
    );
  });
});
