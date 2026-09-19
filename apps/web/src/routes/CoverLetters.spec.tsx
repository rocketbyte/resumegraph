import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  CoverLetterSummary,
  CoverLetterView,
  RunSummary,
} from '@cvgs/core';
import { CoverLetters } from './CoverLetters';
import type { CoverLetterClient, ResumeClient } from '../api';

const doneRun: RunSummary = {
  run_id: 'run-1',
  created_at: '2026-07-20T10:00:00.000Z',
  target_role: 'Staff SRE',
  match_score: 70,
  status: 'done',
};

const view: CoverLetterView = {
  id: 'cl-1',
  run_id: 'run-1',
  created_at: '2026-07-21T10:00:00.000Z',
  target_role: 'Staff SRE',
  letter: {
    recipient: 'Hiring Team',
    greeting: 'Dear Hiring Team,',
    paragraphs: ['I bring real Kubernetes experience.'],
    closing: 'Sincerely,',
    signature: 'Ada Lovelace',
    still_missing: ['terraform'],
  },
};

function stubCover(
  overrides: Partial<CoverLetterClient> = {},
): CoverLetterClient {
  return {
    generateCoverLetter: vi.fn(async (_id, onDelta) => {
      onDelta('drafting…');
      return view;
    }),
    listCoverLetters: async () => [] as CoverLetterSummary[],
    archiveCoverLetter: async (_id, archived) =>
      archived ? '2026-09-19T00:00:00.000Z' : null,
    deleteCoverLetter: async () => undefined,
    getCoverLetter: async () => view,
    ...overrides,
  };
}

function stubResumes(runs: RunSummary[] = [doneRun]): ResumeClient {
  return {
    listRuns: async () => runs,
    getRun: async () => ({ run_id: 'run-1', status: 'done' }),
    exportPdf: () => Promise.reject(new Error('not stubbed')),
    getRunJob: () => Promise.reject(new Error('not stubbed')),
    deleteRun: async () => {
      throw new Error('this fake deletes nothing');
    },
    archiveRun: async () => {
      throw new Error('this fake archives nothing');
    },
    renameRun: async () => {
      throw new Error('this fake renames nothing');
    },
    putPresentation: async () => {
      throw new Error('not used');
    },
  };
}

/* In a router, because the screen reads the job it was sent from off the URL. */
function renderCover(
  cover: CoverLetterClient,
  resumes: ResumeClient,
  search = '',
) {
  return render(
    <MemoryRouter initialEntries={[`/cover-letters${search}`]}>
      <CoverLetters coverClient={cover} resumeClient={resumes} />
    </MemoryRouter>,
  );
}

describe('CoverLetters', () => {
  it('generates a letter from a selected resume and renders it', async () => {
    const cover = stubCover();
    renderCover(cover, stubResumes());

    // Choose the tailored resume and generate.
    fireEvent.change(await screen.findByLabelText('Tailored resume'), {
      target: { value: 'run-1' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /generate cover letter/i }),
    );

    // The streamed letter renders with its grounding audit.
    expect(await screen.findByText('Dear Hiring Team,')).toBeTruthy();
    expect(
      screen.getByText('I bring real Kubernetes experience.'),
    ).toBeTruthy();
    expect(screen.getByText('terraform')).toBeTruthy(); // still_missing
    expect(cover.generateCoverLetter).toHaveBeenCalledWith(
      'run-1',
      expect.any(Function),
    );
  });

  it('guides the user to tailor a resume first when none exist', async () => {
    renderCover(stubCover(), stubResumes([]));
    expect(await screen.findByText(/tailor a resume first/i)).toBeTruthy();
  });

  it('lists previously generated cover letters', async () => {
    const summaries: CoverLetterSummary[] = [
      {
        id: 'cl-9',
        run_id: 'run-1',
        created_at: '2026-07-19T10:00:00.000Z',
        target_role: 'Platform Engineer',
      },
    ];
    renderCover(
      stubCover({ listCoverLetters: async () => summaries }),
      stubResumes(),
    );
    expect(await screen.findByText('Platform Engineer')).toBeTruthy();
  });
});

/**
 * Arriving here about ONE job.
 *
 * A library card offers the letter for the posting it is for, which is the only
 * moment a candidate has that job in mind. Landing here and re-finding it in a
 * select of every résumé they own was the same act performed twice.
 */
describe('arriving from a document card', () => {
  it('preselects the resume the card named', async () => {
    renderCover(stubCover(), stubResumes(), '?run=run-1');
    const select = (await screen.findByLabelText(
      'Tailored resume',
    )) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe('run-1'));
  });

  it('does not write anything on arrival', async () => {
    /*
     * Writing a letter is a billable call. A link that spends an allowance the
     * moment it is followed is one a candidate can follow by accident — from a
     * back button, a reload, or a URL somebody sent them.
     */
    const cover = stubCover();
    renderCover(cover, stubResumes(), '?run=run-1');
    await screen.findByLabelText('Tailored resume');
    expect(cover.generateCoverLetter).not.toHaveBeenCalled();
  });

  it('opens the letter the card named', async () => {
    const cover = stubCover({ getCoverLetter: vi.fn(async () => view) });
    renderCover(cover, stubResumes(), '?letter=cl-1');

    expect(
      await screen.findByText('I bring real Kubernetes experience.'),
    ).toBeTruthy();
    expect(cover.getCoverLetter).toHaveBeenCalledWith('cl-1');
  });

  it('opens it once, so dismissing it sticks', async () => {
    // The fetch sets the letter being shown; an effect watching that would
    // re-run and fetch it again, and reopen what was just dismissed.
    const cover = stubCover({ getCoverLetter: vi.fn(async () => view) });
    renderCover(cover, stubResumes(), '?letter=cl-1');
    await screen.findByText('I bring real Kubernetes experience.');
    expect(cover.getCoverLetter).toHaveBeenCalledTimes(1);
  });
});

describe('CoverLetters — filed like documents', () => {
  const saved: CoverLetterSummary = {
    id: 'cl-1',
    run_id: 'run-1',
    created_at: new Date().toISOString(),
    target_role: 'Staff SRE',
  };

  beforeEach(() => localStorage.clear());

  it('archives a letter into the Archived view', async () => {
    const cover = stubCover({ listCoverLetters: async () => [saved] });
    renderCover(cover, stubResumes());
    await screen.findByRole('heading', { name: /today/i });

    fireEvent.click(
      screen.getByRole('button', { name: /more for staff sre/i }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: /^archive$/i }));
    expect(await screen.findByText(/no cover letters yet/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /more views/i }));
    fireEvent.click(
      screen.getByRole('menuitemcheckbox', { name: /archived/i }),
    );
    expect(
      await screen.findByRole('button', { name: /open staff sre/i }),
    ).toBeTruthy();
  });

  it('deletes a letter only after confirmation', async () => {
    const deleteCoverLetter = vi.fn(async () => undefined);
    const cover = stubCover({
      listCoverLetters: async () => [saved],
      deleteCoverLetter,
    });
    renderCover(cover, stubResumes());
    await screen.findByRole('heading', { name: /today/i });

    fireEvent.click(
      screen.getByRole('button', { name: /more for staff sre/i }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: /delete/i }));
    expect(deleteCoverLetter).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /delete it/i }));
    await waitFor(() => expect(deleteCoverLetter).toHaveBeenCalledWith('cl-1'));
    expect(await screen.findByText(/no cover letters yet/i)).toBeTruthy();
  });

  it('remembers the list view for letters on its own', async () => {
    const cover = stubCover({ listCoverLetters: async () => [saved] });
    const { unmount } = renderCover(cover, stubResumes());
    await screen.findByRole('heading', { name: /today/i });
    fireEvent.click(screen.getByRole('button', { name: 'List view' }));
    unmount();

    const { container } = renderCover(cover, stubResumes());
    await screen.findByRole('heading', { name: /today/i });
    expect(container.querySelector('.library-row')).toBeTruthy();
    expect(localStorage.getItem('cvgs.library.layout')).toBeNull();
  });
});
