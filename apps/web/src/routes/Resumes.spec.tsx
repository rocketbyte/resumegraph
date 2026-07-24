import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { RunSummary, RunView } from '@cvgs/core';
import { Resumes } from './Resumes';
import type { ResumeClient } from '../api';

const summaries: RunSummary[] = [
  {
    run_id: 'run-2',
    created_at: '2026-07-20T10:00:00.000Z',
    target_role: 'Staff SRE',
    match_score: 72,
    status: 'done',
  },
  {
    run_id: 'run-1',
    created_at: '2026-07-18T10:00:00.000Z',
    target_role: 'Platform Engineer',
    status: 'awaiting_answers',
  },
];

function stubClient(overrides: Partial<ResumeClient> = {}): ResumeClient {
  return {
    listRuns: async () => summaries,
    getRun: async () => ({ run_id: 'run-2', status: 'done' }) as RunView,
    ...overrides,
  };
}

function renderResumes(client: ResumeClient) {
  return render(
    <MemoryRouter>
      <Resumes client={client} />
    </MemoryRouter>,
  );
}

describe('Resumes library', () => {
  it('lists saved resumes with role, match, and status', async () => {
    renderResumes(stubClient());
    expect(await screen.findByText('Staff SRE')).toBeTruthy();
    expect(screen.getByText('Platform Engineer')).toBeTruthy();
    expect(screen.getByText('Match 72%')).toBeTruthy();
    // Each entry links to its run detail.
    const link = screen.getByText('Staff SRE').closest('a');
    expect(link?.getAttribute('href')).toBe('/resumes/run-2');
  });

  it('offers starting a new tailoring', async () => {
    renderResumes(stubClient());
    await screen.findByText('Staff SRE');
    const newLink = screen.getByRole('link', { name: /tailor a new resume/i });
    expect(newLink.getAttribute('href')).toBe('/resumes/new');
  });

  it('shows a guiding empty state when there are no resumes', async () => {
    renderResumes(stubClient({ listRuns: async () => [] }));
    expect(await screen.findByText(/no resumes yet/i)).toBeTruthy();
    expect(
      screen.getByRole('link', { name: /start your first/i }),
    ).toBeTruthy();
  });
});
