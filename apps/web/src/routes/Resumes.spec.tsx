import { fireEvent, render, screen } from '@testing-library/react';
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
    listSourceResumes: async () => [],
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
    expect(screen.getByText('72% match')).toBeTruthy();
    expect(screen.getByText('Interview pending')).toBeTruthy();
    // Each card links to its run detail.
    const card = screen.getByText('Staff SRE').closest('.doc-card');
    expect(card?.querySelector('a')?.getAttribute('href')).toBe(
      '/resumes/run-2',
    );
  });

  it('offers starting a new tailoring from its empty state', async () => {
    // With documents present the create action is the top bar's, not the
    // page's — the empty state still needs its own, since there is nothing
    // else on screen to act on.
    renderResumes(stubClient({ listRuns: async () => [] }));
    const start = await screen.findByRole('link', {
      name: /start your first/i,
    });
    expect(start.getAttribute('href')).toBe('/resumes/new');
  });

  it('filters the loaded list without refetching', async () => {
    renderResumes(stubClient());
    await screen.findByText('Staff SRE');

    fireEvent.click(screen.getByRole('radio', { name: 'Ready' }));
    expect(screen.getByText('Staff SRE')).toBeTruthy();
    expect(screen.queryByText('Platform Engineer')).toBeNull();

    fireEvent.click(screen.getByRole('radio', { name: 'In progress' }));
    expect(screen.queryByText('Staff SRE')).toBeNull();
    expect(screen.getByText('Platform Engineer')).toBeTruthy();
  });

  it('narrows the list to the searched role', async () => {
    render(
      <MemoryRouter initialEntries={['/resumes?q=platform']}>
        <Resumes client={stubClient()} />
      </MemoryRouter>,
    );
    expect(await screen.findByText('Platform Engineer')).toBeTruthy();
    expect(screen.queryByText('Staff SRE')).toBeNull();
  });

  it('shows a guiding empty state when there are no resumes', async () => {
    renderResumes(stubClient({ listRuns: async () => [] }));
    expect(await screen.findByText(/no resumes yet/i)).toBeTruthy();
    expect(
      screen.getByRole('link', { name: /start your first/i }),
    ).toBeTruthy();
  });
});
