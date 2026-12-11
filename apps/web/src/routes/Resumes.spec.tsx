import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type {
  CoverLetterSummary,
  CoverLetterView,
  RunSummary,
  RunView,
} from '@resumegraph/core';
import { Resumes } from './Resumes';
import type { BlankRunClient, CoverLetterClient, ResumeClient } from '../api';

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
    getRunJob: () => Promise.reject(new Error('not stubbed')),
    deleteRun: async () => {
      throw new Error('this fake deletes nothing');
    },
    renameRun: async () => {
      throw new Error('this fake renames nothing');
    },
    archiveRun: async (_runId, archived) =>
      archived ? '2026-09-18T00:00:00.000Z' : null,
    putPresentation: async () => {
      throw new Error('this fake is read-only');
    },
    ...overrides,
  };
}

/*
 * Injected in every render, so the screen never reaches for the real
 * fetch-backed client. Defaults to "no letters written", which is what a new
 * account has and what a failed listing degrades to.
 */
function stubCover(letters: CoverLetterSummary[] = []): CoverLetterClient {
  return {
    listCoverLetters: async () => letters,
    archiveCoverLetter: async (_id, archived) =>
      archived ? '2026-09-19T00:00:00.000Z' : null,
    deleteCoverLetter: async () => undefined,
    exportCoverLetterPdf: async () => new Blob(['%PDF-']),
    updateCoverLetter: async () => ({}) as CoverLetterView,
    generateFromPosting: async () => {
      throw new Error('this fake writes nothing');
    },
    getCoverLetter: async () => ({}) as CoverLetterView,
    generateCoverLetter: async () => {
      throw new Error('this fake writes nothing');
    },
  };
}

/* Where the screen navigated to, since a blank document is minted and then
   OPENED — the destination is half of what that control does. */
function Where() {
  return <span data-testid="where">{useLocation().pathname}</span>;
}

function stubBlank(overrides: Partial<BlankRunClient> = {}): BlankRunClient {
  return {
    createBlankRun: async () => ({ run_id: 'blank-1' }),
    importResume: async () => ({ run_id: 'import-1' }),
    ...overrides,
  };
}

function renderResumes(
  client: ResumeClient,
  search = '',
  coverClient: CoverLetterClient = stubCover(),
  blankClient: Partial<BlankRunClient> = {},
) {
  return render(
    <MemoryRouter initialEntries={[`/resumes${search}`]}>
      <Resumes
        client={client}
        coverClient={coverClient}
        blankClient={stubBlank(blankClient)}
      />
      <Where />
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
    expect(screen.getByText('91% match')).toBeTruthy();
    expect(screen.queryByText(/72%/)).toBeNull();
    // An in-flight run has no tailored resume yet, so it shows the original's.
    expect(screen.getByText('40% before tailoring')).toBeTruthy();
    /* Named from the candidate's side: "awaiting answers" is the server
       waiting, "Needs answers" is the one card in the grid asking for them. */
    expect(screen.getByText('Needs answers')).toBeTruthy();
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

  /*
   * The library holds two kinds of document and used to draw them as one kind
   * of card. These are the browsing half of telling them apart; the card's own
   * half is in `DocumentCard.spec.tsx`.
   */
  describe('telling the two kinds of document apart', () => {
    const mixed: RunSummary[] = [
      ...summaries,
      {
        run_id: 'run-3',
        created_at: '2026-07-19T10:00:00.000Z',
        origin: 'scratch',
        status: 'done',
      },
      {
        run_id: 'run-4',
        created_at: '2026-07-17T10:00:00.000Z',
        origin: 'scratch',
        name: 'My own words',
        status: 'done',
      },
    ];
    const mixedClient = () => stubClient({ listRuns: async () => mixed });

    it('filters to the documents started from a blank page', async () => {
      renderResumes(mixedClient());
      await screen.findByText('Staff SRE');

      fireEvent.click(
        screen.getByRole('button', { name: 'Blank', pressed: false }),
      );

      expect(screen.getByText('My own words')).toBeTruthy();
      expect(screen.queryByText('Staff SRE')).toBeNull();
      expect(screen.queryByText('Platform Engineer')).toBeNull();
    });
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
});

/**
 * The other document a candidate makes for a posting.
 *
 * It was reachable only from a screen that asked them to find the resume again
 * in a select of every resume they own — the same act they had just performed
 * by choosing a card. One control per card, with two states, because a job has
 * at most one letter.
 */
describe('the cover letter for a job', () => {
  it('offers to write one for a finished resume', async () => {
    renderResumes(stubClient());
    const write = await screen.findByRole('link', {
      name: /write a cover letter for staff sre/i,
    });
    // Carries the job to the screen that can write it, rather than landing
    // there empty.
    expect(write.getAttribute('href')).toBe('/cover-letters?run=run-2');
  });

  it('still lists the documents when the letters cannot be loaded', async () => {
    // The screen is for resumes. A failing letters listing degrades to "none
    // written", which is one press away from the truth either way.
    renderResumes(stubClient(), '', {
      ...stubCover(),
      listCoverLetters: async () => {
        throw new Error('offline');
      },
    });
    expect(await screen.findByText('Staff SRE')).toBeTruthy();
    expect(
      await screen.findByRole('link', {
        name: /write a cover letter for staff sre/i,
      }),
    ).toBeTruthy();
  });
});

/**
 * Starting another document, from the place you are already looking.
 *
 * The sidebar has a row for it, which is the chrome. This is the same
 * destination as a page-shaped thing standing in the grid beside the documents
 * it would join — the shape of what you get being the clearest description of
 * it.
 */
describe('the way into a new document, at the head of the library', () => {
  it('asks which way, then mints the document', async () => {
    /*
     * From scratch means a real document, not a form: an empty resume carrying
     * the candidate's own name, straight into the editor. The review screen
     * would be a page of headings with nothing under them.
     */
    renderResumes(stubClient());
    fireEvent.click(
      await screen.findByRole('button', { name: /start a new resume/i }),
    );
    fireEvent.click(
      await screen.findByRole('button', { name: /blank resume/i }),
    );
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        '/resumes/blank-1/editor',
      ),
    );
  });
});

/**
 * Getting rid of a document.
 *
 * The library could grow and never shrink: a run that failed, or one the
 * candidate abandoned mid-interview, stayed on the shelf forever. It is also
 * the delete path for personal data — a run holds resume text and interview
 * answers — so "remove it" has to mean the record is gone.
 */
describe('deleting a document', () => {
  const openMenu = async (role: string) => {
    fireEvent.click(
      await screen.findByRole('button', {
        name: new RegExp(`more for ${role}`, 'i'),
      }),
    );
  };

  it('asks before it does it', async () => {
    // It cannot be undone afterwards, so it is confirmed before.
    renderResumes(stubClient());
    await openMenu('Staff SRE');
    fireEvent.click(screen.getByRole('menuitem', { name: /delete/i }));

    expect(await screen.findByText(/delete staff sre\?/i)).toBeTruthy();
    // And says what else goes with it — a letter carries the same content.
    expect(
      screen.getByText(/along with any cover letters written from it/i),
    ).toBeTruthy();
  });

  it('says so when it could not be deleted, and keeps the card', async () => {
    // Closing on a failure would leave the candidate believing it was gone.
    renderResumes(
      stubClient({
        deleteRun: async () => {
          throw new Error('offline');
        },
      }),
    );
    await openMenu('Staff SRE');
    fireEvent.click(screen.getByRole('menuitem', { name: /delete/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringMatching(/couldn.t delete this/i),
    );
    expect(screen.getByText('Staff SRE')).toBeTruthy();
  });
});

describe('Resumes library — archiving', () => {
  it('moves an archived document out of the default view and into Archived', async () => {
    renderResumes(stubClient());
    await screen.findByText('Staff SRE');

    fireEvent.click(
      screen.getByRole('button', { name: /more for staff sre/i }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: /^archive$/i }));
    await waitFor(() => expect(screen.queryByText('Staff SRE')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: /more views/i }));
    fireEvent.click(
      screen.getByRole('menuitemcheckbox', { name: /archived/i }),
    );
    expect(
      await screen.findByRole('heading', { name: /archived documents/i }),
    ).toBeTruthy();
    expect(screen.getByText('Staff SRE')).toBeTruthy();
    expect(screen.queryByText('Platform Engineer')).toBeNull();
  });
});

describe('arriving from the landing page with a template', () => {
  function WhereFull() {
    const { pathname, search } = useLocation();
    return <span data-testid="where-full">{pathname + search}</span>;
  }

  function arrive(search: string, empty = false) {
    const client = stubClient(empty ? { listRuns: async () => [] } : {});
    return render(
      <MemoryRouter initialEntries={[`/resumes${search}`]}>
        <Resumes
          client={client}
          coverClient={stubCover()}
          blankClient={stubBlank()}
        />
        <WhereFull />
      </MemoryRouter>,
    );
  }

  it('lets an empty library start blank, not only tailor', async () => {
    arrive('', true);
    fireEvent.click(
      await screen.findByRole('link', {
        name: 'Start blank or from your resume',
      }),
    );
    fireEvent.click(await screen.findByRole('button', { name: /blank/i }));
    await waitFor(() =>
      expect(screen.getByTestId('where-full').textContent).toBe(
        '/resumes/blank-1/editor',
      ),
    );
  });

  it('opens the editor of the new resume in that template', async () => {
    arrive('?start=1&template=executive');
    fireEvent.click(await screen.findByRole('button', { name: /blank/i }));
    await waitFor(() =>
      expect(screen.getByTestId('where-full').textContent).toBe(
        '/resumes/blank-1/editor?template=executive',
      ),
    );
  });
});
