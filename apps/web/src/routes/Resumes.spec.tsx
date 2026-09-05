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
    match_score_after: 91,
    status: 'done',
  },
  {
    run_id: 'run-1',
    created_at: '2026-07-18T10:00:00.000Z',
    target_role: 'Platform Engineer',
    match_score: 40,
    status: 'awaiting_answers',
  },
];

function stubClient(overrides: Partial<ResumeClient> = {}): ResumeClient {
  return {
    listRuns: async () => summaries,
    getRun: async () => ({ run_id: 'run-2', status: 'done' }) as RunView,
    exportPdf: () => Promise.reject(new Error('not stubbed')),
    putPresentation: async () => {
      throw new Error('this fake is read-only');
    },
    ...overrides,
  };
}

function renderResumes(client: ResumeClient, search = '') {
  return render(
    <MemoryRouter initialEntries={[`/resumes${search}`]}>
      <Resumes client={client} />
    </MemoryRouter>,
  );
}

describe('Resumes library', () => {
  it('lists saved resumes with role, match, and status', async () => {
    renderResumes(stubClient());
    expect(await screen.findByText('Staff SRE')).toBeTruthy();
    expect(screen.getByText('Platform Engineer')).toBeTruthy();
    // A finished run shows the TAILORED resume's match, not the uploaded
    // resume's (#27) — and says which, so the two are not read as one.
    expect(screen.getByText('91% tailored')).toBeTruthy();
    expect(screen.queryByText(/72%/)).toBeNull();
    // An in-flight run has no tailored resume yet, so it shows the original's.
    expect(screen.getByText('40% original')).toBeTruthy();
    expect(screen.getByText('Interview pending')).toBeTruthy();
    // The card's title IS the link, and it stretches over the whole card — so
    // the target is the card, and the href lives on the title.
    const open = screen.getByText('Staff SRE').closest('a');
    expect(open?.getAttribute('href')).toBe('/resumes/run-2');
  });

  it('offers starting a new tailoring from its empty state', async () => {
    // With documents present the create action is the top bar's, not the
    // page's — the empty state still needs its own, since there is nothing
    // else on screen to act on.
    renderResumes(stubClient({ listRuns: async () => [] }));
    const start = await screen.findByRole('link', {
      name: /tailor my first resume/i,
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

  it('explains what a document is, briefly', async () => {
    /*
     * Someone looking at an empty screen is deciding whether to bother, not
     * studying the pipeline. Two sentences: what they give, what they get, and
     * the promise the product rests on.
     */
    renderResumes(stubClient({ listRuns: async () => [] }));
    expect(
      await screen.findByText(/let’s make your first resume/i),
    ).toBeTruthy();
    expect(screen.getByText(/paste a job posting/i)).toBeTruthy();
    expect(screen.getByText(/what you have really done/i)).toBeTruthy();
  });

  it('keeps the empty state short enough to read', async () => {
    /*
     * A guard, not a style note. This copy grew to a lede, three explained
     * steps and a tinted aside before anyone read it — on a screen whose whole
     * job is to get someone to click one button.
     */
    renderResumes(stubClient({ listRuns: async () => [] }));
    const body = await screen.findByText(/paste a job posting/i);
    expect((body.textContent ?? '').split(/\s+/).length).toBeLessThan(45);
  });

  it('tells a newcomer their first resume also starts their global resume', async () => {
    renderResumes(stubClient({ listRuns: async () => [] }));
    await screen.findByText(/let’s make your first resume/i);
    const link = screen.getByRole('link', { name: /global resume/i });
    expect(link.getAttribute('href')).toBe('/global-resume');
  });

  it('says something different when a search matches nothing', async () => {
    // "Nothing matches" is not the same state as "you have none" and must not
    // teach the product to someone who already knows it.
    renderResumes(stubClient(), '?q=zzzz');
    expect(await screen.findByText(/nothing matches/i)).toBeTruthy();
    expect(screen.queryByText(/let’s make your first resume/i)).toBeNull();
  });
});

/*
 * A run whose interview never finished has no document to open. Sending it to
 * the saved-resume page would show an empty shell of something the candidate
 * has already spent an allowance on.
 */
describe('an unfinished interview in the library', () => {
  it('sends the whole card back into the tailoring flow', async () => {
    renderResumes(stubClient());
    const link = await screen.findByRole('link', {
      name: /continue the interview for platform engineer/i,
    });
    expect(link.getAttribute('href')).toBe('/resumes/run-1/interview');
  });

  it('still opens a finished one as a document', async () => {
    renderResumes(stubClient());
    const link = await screen.findByRole('link', { name: /open staff sre/i });
    expect(link.getAttribute('href')).toBe('/resumes/run-2');
  });

  it('never routes an unfinished one at its own document', async () => {
    /*
     * The card is the only target now, so this is the only place the rule can
     * be enforced — there is no longer a button to withhold. Asserted over
     * every card's href rather than over the one we expect to be wrong, so a
     * third status routed carelessly fails here too.
     */
    renderResumes(stubClient());
    await screen.findByText('Platform Engineer');

    const hrefs = screen
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/resumes/run-1/interview');
    expect(hrefs).not.toContain('/resumes/run-1');
  });
});
