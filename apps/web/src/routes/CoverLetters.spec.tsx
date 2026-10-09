import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  CoverLetterEdit,
  CoverLetterSummary,
  CoverLetterView,
  RunSummary,
} from '@cvgs/core';
import { CoverLetters } from './CoverLetters';
import {
  NoCareerProfileError,
  type CoverLetterClient,
  type ResumeClient,
} from '../api';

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
    exportCoverLetterPdf: async () => new Blob(['%PDF-']),
    updateCoverLetter: async (_id: string, edit: CoverLetterEdit) => ({
      ...view,
      ...edit,
    }),
    generateFromPosting: async () => {
      throw new Error('this fake writes nothing');
    },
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

describe('CoverLetters — the composer', () => {
  /* Opens the composer from the empty library's call to action. */
  async function openComposer() {
    fireEvent.click(
      await screen.findByRole('button', { name: /write a cover letter/i }),
    );
    return screen.findByRole('dialog');
  }

  it('writes from a tailored resume chosen in the list, with the notes given', async () => {
    const cover = stubCover();
    renderCover(cover, stubResumes());
    await openComposer();

    fireEvent.click(await screen.findByRole('button', { name: /staff sre/i }));
    fireEvent.change(screen.getByLabelText('Addressed to'), {
      target: { value: 'Dana Ruiz' },
    });
    fireEvent.click(screen.getByRole('button', { name: /write my letter/i }));

    // On its page — and only the letter: what it could not claim stays off it.
    expect(await screen.findByText('Dear Hiring Team,')).toBeTruthy();
    expect(
      screen.getByText('I bring real Kubernetes experience.'),
    ).toBeTruthy();
    expect(screen.queryByText('terraform')).toBeNull();
    expect(cover.generateCoverLetter).toHaveBeenCalledWith(
      'run-1',
      expect.any(Function),
      { recipient: 'Dana Ruiz' },
    );
  });

  it('writes from a pasted posting', async () => {
    const generateFromPosting = vi.fn(async () => view);
    const cover = stubCover({ generateFromPosting });
    renderCover(cover, stubResumes());
    await openComposer();

    fireEvent.click(screen.getByRole('tab', { name: /a job posting/i }));
    fireEvent.change(screen.getByLabelText('Job posting'), {
      target: { value: 'Senior SRE at Globex.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /write my letter/i }));

    expect(await screen.findByText('Dear Hiring Team,')).toBeTruthy();
    expect(generateFromPosting).toHaveBeenCalledWith(
      'Senior SRE at Globex.',
      expect.any(Function),
      undefined,
    );
  });

  it('says why a posting letter needs a career profile, and stays on Details', async () => {
    const cover = stubCover({
      generateFromPosting: vi.fn(async () => {
        throw new NoCareerProfileError();
      }),
    });
    renderCover(cover, stubResumes());
    await openComposer();

    fireEvent.click(screen.getByRole('tab', { name: /a job posting/i }));
    fireEvent.change(screen.getByLabelText('Job posting'), {
      target: { value: 'A posting.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /write my letter/i }));

    expect((await screen.findByRole('alert')).textContent).toMatch(
      /career profile/i,
    );
    expect(
      screen.getByRole('button', { name: /write my letter/i }),
    ).toBeTruthy();
  });

  it('offers the posting when there are no tailored resumes', async () => {
    renderCover(stubCover(), stubResumes([]));
    await openComposer();
    expect(
      screen.getByText(/don’t have any tailored resumes yet/i),
    ).toBeTruthy();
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
 * select of every resume they own was the same act performed twice.
 */
describe('arriving from a document card', () => {
  it('opens the composer on that resume, ready for details', async () => {
    renderCover(stubCover(), stubResumes(), '?run=run-1');
    expect(await screen.findByText(/from staff sre/i)).toBeTruthy();
    expect(screen.getByLabelText('Addressed to')).toBeTruthy();
  });

  it('does not write anything on arrival', async () => {
    /*
     * Writing a letter is a billable call. A link that spends an allowance the
     * moment it is followed is one a candidate can follow by accident — from a
     * back button, a reload, or a URL somebody sent them.
     */
    const cover = stubCover();
    renderCover(cover, stubResumes(), '?run=run-1');
    await screen.findByText(/from staff sre/i);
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

  /*
   * Revising a letter is typing, not writing: it reaches the store and never
   * the model, so a candidate may do it as often as they like.
   */
  it('saves an edited letter and shows it, without writing anything', async () => {
    const updateCoverLetter = vi.fn(
      async (_id: string, edit: CoverLetterEdit) => ({
        ...view,
        ...edit,
      }),
    );
    const cover = stubCover({
      getCoverLetter: vi.fn(async () => view),
      updateCoverLetter,
    });
    renderCover(cover, stubResumes(), '?letter=cl-1');
    await screen.findByText('I bring real Kubernetes experience.');

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByLabelText(/letter/i), {
      target: {
        value: 'Dear Acme,\n\nI run Kubernetes in production.\n\nBest regards,',
      },
    });
    fireEvent.change(screen.getByLabelText(/your name/i), {
      target: { value: 'Ada L.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => expect(updateCoverLetter).toHaveBeenCalled());
    const [, edit] = updateCoverLetter.mock.calls[0] as [
      string,
      CoverLetterEdit,
    ];
    expect(edit.letter.greeting).toBe('Dear Acme,');
    expect(edit.letter.paragraphs).toEqual(['I run Kubernetes in production.']);
    expect(edit.letter.closing).toBe('Best regards,');
    expect(edit.letter.signature).toBe('Ada L.');

    // Back to the page, showing what was saved.
    expect(
      await screen.findByText('I run Kubernetes in production.'),
    ).toBeTruthy();
    expect(cover.generateCoverLetter).not.toHaveBeenCalled();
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

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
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
