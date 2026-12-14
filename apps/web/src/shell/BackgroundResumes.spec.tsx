import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import type { RunSummary } from '@resumegraph/core';
import { BackgroundResumes } from './BackgroundResumes';

const run = (status: RunSummary['status'], minutesAgo = 0): RunSummary => ({
  run_id: 'run-7',
  created_at: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
  status,
  unattended: true,
  job_label: 'Senior Accountant · Brightline',
});

beforeEach(() => localStorage.clear());

describe('a resume written in the background', () => {
  it('says it is being written, then that it is ready, and opens it', async () => {
    const listRuns = vi
      .fn<() => Promise<RunSummary[]>>()
      .mockResolvedValueOnce([run('writing')])
      .mockResolvedValue([run('done')]);
    render(
      <MemoryRouter initialEntries={['/applications']}>
        <Routes>
          <Route path="/resumes/:id" element={<p>Resume page</p>} />
          <Route path="*" element={<p>Applications page</p>} />
        </Routes>
        <BackgroundResumes client={{ listRuns }} pollMs={20} />
        <Toaster />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText(
        'Writing your resume for Senior Accountant · Brightline…',
      ),
    ).toBeTruthy();
    expect(
      await screen.findByText(
        'Your resume for Senior Accountant · Brightline is ready',
      ),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(await screen.findByText('Resume page')).toBeTruthy();
  });

  it.each([
    ['failed', run('failed')],
    /* Cut off mid-way, it never says it failed: still "writing" an hour on. */
    ['stopped without a word', run('writing', 60)],
  ])('tells me when it could not be finished (%s)', async (_, stopped) => {
    render(
      <MemoryRouter>
        <BackgroundResumes
          client={{ listRuns: async () => [stopped] }}
          pollMs={20}
        />
        <Toaster />
      </MemoryRouter>,
    );
    expect(
      await screen.findByText(
        'We couldn’t finish your resume for Senior Accountant · Brightline',
      ),
    ).toBeTruthy();
  });
});
