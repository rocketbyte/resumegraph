import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import type {
  CoverLetterSummary,
  CoverLetterView,
  RunSummary,
  RunView,
} from '@cvgs/core';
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

    it('keeps the search term when the filter is pressed', async () => {
      /* The filter and the search both live in the address now. Writing one
         must not drop the other — which is exactly what a filter held in
         `useState` beside a URL search term used to do on a reload. */
      render(
        <MemoryRouter initialEntries={['/resumes?q=resume']}>
          <Resumes client={mixedClient()} />
        </MemoryRouter>,
      );
      await screen.findByText(/^Resume — /);

      fireEvent.click(
        screen.getByRole('button', { name: 'Tailored', pressed: false }),
      );

      /* Still searching, now within the tailored documents — and none of them
         match "resume", so the list is empty rather than unfiltered. */
      expect(screen.queryByText(/^Resume — /)).toBeNull();
      expect(screen.queryByText('Staff SRE')).toBeNull();
    });

    it('restores the filters from the address', async () => {
      /* A filtered library that could not survive a reload was a filter held in
         `useState` beside a search term held in the URL. */
      render(
        <MemoryRouter initialEntries={['/resumes?origin=scratch']}>
          <Resumes client={mixedClient()} />
        </MemoryRouter>,
      );

      expect(await screen.findByText('My own words')).toBeTruthy();
      expect(screen.queryByText('Staff SRE')).toBeNull();
    });

    it('lists everything for a filter value it does not recognise', async () => {
      /* An address can be typed and shared. Showing nothing would read as an
         empty library, which is the one answer that would frighten anybody. */
      render(
        <MemoryRouter initialEntries={['/resumes?origin=nonsense']}>
          <Resumes client={mixedClient()} />
        </MemoryRouter>,
      );

      expect(await screen.findByText('Staff SRE')).toBeTruthy();
      expect(screen.getByText('My own words')).toBeTruthy();
    });

    it('finds a document started from a blank page by its title', async () => {
      /* Search matched `target_role`, the one field such a document does not
         have, so no term could reach one. */
      render(
        <MemoryRouter initialEntries={['/resumes?q=my own words']}>
          <Resumes client={mixedClient()} />
        </MemoryRouter>,
      );

      expect(await screen.findByText('My own words')).toBeTruthy();
      expect(screen.queryByText('Staff SRE')).toBeNull();
    });

    it('retitles a renamed document in place', async () => {
      renderResumes(
        stubClient({
          listRuns: async () => mixed,
          renameRun: async (_id, name) => name,
        }),
      );
      await screen.findByText('My own words');

      fireEvent.click(
        screen.getByRole('button', { name: 'More for My own words' }),
      );
      fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
      fireEvent.change(screen.getByLabelText('Name'), {
        target: { value: 'Renamed on the card' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));

      expect(await screen.findByText('Renamed on the card')).toBeTruthy();
      expect(screen.queryByText('My own words')).toBeNull();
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

  it('explains what a document is, briefly', async () => {
    /*
     * Someone looking at an empty screen is deciding whether to bother, not
     * studying the pipeline. Two sentences: what they give, what they get, and
     * the promise the product rests on.
     */
    renderResumes(stubClient({ listRuns: async () => [] }));
    expect(await screen.findByText(/create your first resume/i)).toBeTruthy();
    expect(screen.getByText(/paste a job posting/i)).toBeTruthy();
    expect(screen.getByText(/what you’ve actually done/i)).toBeTruthy();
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

  it('tells a newcomer their first resume also starts their career profile', async () => {
    renderResumes(stubClient({ listRuns: async () => [] }));
    await screen.findByText(/create your first resume/i);
    const link = screen.getByRole('link', { name: /career profile/i });
    expect(link.getAttribute('href')).toBe('/global-resume');
  });

  it('says something different when a search matches nothing', async () => {
    // "Nothing matches" is not the same state as "you have none" and must not
    // teach the product to someone who already knows it.
    renderResumes(stubClient(), '?q=zzzz');
    expect(await screen.findByText(/nothing matches/i)).toBeTruthy();
    expect(screen.queryByText(/create your first resume/i)).toBeNull();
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

/**
 * The other document a candidate makes for a posting.
 *
 * It was reachable only from a screen that asked them to find the resume again
 * in a select of every resume they own — the same act they had just performed
 * by choosing a card. One control per card, with two states, because a job has
 * at most one letter.
 */
describe('the cover letter for a job', () => {
  const letter: CoverLetterSummary = {
    id: 'cl-1',
    run_id: 'run-2',
    created_at: '2026-07-21T10:00:00.000Z',
    target_role: 'Staff SRE',
  };

  it('offers to write one for a finished resume', async () => {
    renderResumes(stubClient());
    const write = await screen.findByRole('link', {
      name: /write a cover letter for staff sre/i,
    });
    // Carries the job to the screen that can write it, rather than landing
    // there empty.
    expect(write.getAttribute('href')).toBe('/cover-letters?run=run-2');
  });

  it('offers to view the one already written', async () => {
    renderResumes(stubClient(), '', stubCover([letter]));
    const view = await screen.findByRole('link', {
      name: /view the cover letter for staff sre/i,
    });
    expect(view.getAttribute('href')).toBe('/cover-letters?letter=cl-1');
    expect(
      screen.queryByRole('link', {
        name: /write a cover letter for staff sre/i,
      }),
      'one slot, two states — never both',
    ).toBeNull();
  });

  it('says what it does with an icon and a tooltip, not a line of its own', async () => {
    /*
     * A full-width button under the status row gave a card with a letter a
     * different height from one without, so a grid of documents lined up or did
     * not on the strength of a fact about one of them.
     *
     * Icon-only needs both halves: `aria-label` is the name a screen reader
     * reads, `title` the tooltip a pointer gets. The menu button beside it
     * already carries that pair, and one tooltip mechanism next to a different
     * one is worse than either.
     */
    renderResumes(stubClient());
    const write = await screen.findByRole('link', {
      name: /write a cover letter for staff sre/i,
    });
    /*
     * A WORD, not a glyph alone. Icon-only was tried and does not survive this
     * action: an envelope reads as email, a sparkle as "the model did
     * something", and the honest picture — a document — is what this card's
     * menu already uses for the RESUME. Nothing at 18px draws "cover letter"
     * beside a resume.
     */
    expect(write.textContent).toBe('Write letter');
    expect(write.getAttribute('title')).toBe('Write cover letter');
    expect(write.querySelector('svg'), 'the mark is drawn too').toBeTruthy();
    /* The full sentence stays the accessible name: "Write letter" does not say
       which job, and a page of these would announce the same three words. */
    expect(write.getAttribute('aria-label')).toMatch(/for staff sre/i);

    // In the footer row with the status and the menu, not below them.
    const foot = write.closest('.doc-card__foot');
    expect(foot, 'it sits in the footer row').toBeTruthy();
    expect(
      within(foot as HTMLElement).getByRole('button', {
        name: /more for staff sre/i,
      }),
      'beside the menu',
    ).toBeTruthy();
  });

  it('marks a written letter differently from one still to write', async () => {
    // The icon is the only thing that says which, so the two must not share it.
    const { unmount } = renderResumes(stubClient(), '', stubCover([letter]));
    const view = await screen.findByRole('link', {
      name: /view the cover letter for staff sre/i,
    });
    const viewMark = view.querySelector('svg path')?.getAttribute('d');
    expect(view.textContent).toBe('Cover letter');
    expect(view.getAttribute('title')).toBe('View cover letter');
    unmount();

    renderResumes(stubClient());
    const write = await screen.findByRole('link', {
      name: /write a cover letter for staff sre/i,
    });
    expect(write.querySelector('svg path')?.getAttribute('d')).not.toBe(
      viewMark,
    );
  });

  it('offers nothing for a resume that is not finished', async () => {
    /*
     * A letter is grounded in a finished resume and the answers behind it, so a
     * run still in the pipeline has nothing to write one from — which is the
     * same rule the cover-letters screen applies to its own select.
     */
    renderResumes(stubClient());
    await screen.findByText('Platform Engineer');
    expect(
      screen.queryByRole('link', {
        name: /cover letter for platform engineer/i,
      }),
    ).toBeNull();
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
  it('is the first tile, before the documents', async () => {
    /*
     * First, not last. Last moves as the library grows — in the corner with
     * three documents, below the fold with twelve — and a control whose
     * position depends on how much you own is one you have to look for.
     */
    const { container } = renderResumes(stubClient());
    await screen.findByText('Staff SRE');

    const cards = [...container.querySelectorAll('.resume-list > li')];
    /*
     * ONE tile, not two. Both ways to start a document are behind it — the
     * grid's head stays a single offer however many ways in there turn out
     * to be.
     */
    expect(cards[0]?.querySelector('.doc-new')).toBeTruthy();
    expect(cards).toHaveLength(3); // the tile plus two resumes
  });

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
    expect(await screen.findByTestId('where')).toHaveProperty(
      'textContent',
      '/resumes/blank-1/editor',
    );
  });

  it('offers tailoring underneath, without competing with it', async () => {
    // The product's other answer, named here rather than left to the sidebar —
    // and secondary, so the two offers do not compete to be pressed.
    renderResumes(stubClient());
    const alt = (await screen.findByText(/or tailor one to a job/i)).closest(
      'a',
    );
    expect(alt?.getAttribute('href')).toBe('/resumes/new');
  });

  it('says so when it could not start one', async () => {
    renderResumes(stubClient(), '', stubCover(), {
      createBlankRun: async () => {
        throw new Error('offline');
      },
    });
    fireEvent.click(
      await screen.findByRole('button', { name: /start a new resume/i }),
    );
    fireEvent.click(
      await screen.findByRole('button', { name: /blank resume/i }),
    );
    expect(await screen.findByText(/couldn.t start it/i)).toBeTruthy();
  });

  it('stays away from an empty library', async () => {
    /*
     * That screen already has an empty state whose whole job is this, with room
     * to say what a document is and what starting one costs. Two invitations on
     * one empty screen is the second one apologising for the first.
     */
    renderResumes(stubClient({ listRuns: async () => [] }));
    expect(await screen.findByText(/create your first resume/i)).toBeTruthy();
    expect(screen.queryByText('New document')).toBeNull();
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

  it('does not dress the destructive answer as the safe one', async () => {
    /*
     * "Delete it" was the accent primary — the colour every other action in the
     * product uses for "yes, go on" — so the one button here that cannot be
     * undone was the one that looked recommended.
     */
    renderResumes(stubClient());
    await openMenu('Staff SRE');
    fireEvent.click(screen.getByRole('menuitem', { name: /delete/i }));

    const confirm = await screen.findByRole('button', { name: 'Delete' });
    expect(confirm.dataset['variant']).toBe('destructive');
    expect(
      screen.getByRole('button', { name: 'Cancel' }).dataset['variant'],
    ).toBe('outline');
  });

  it('keeps it when the candidate backs out', async () => {
    const deleted: string[] = [];
    renderResumes(
      stubClient({
        deleteRun: async (id) => {
          deleted.push(id);
        },
      }),
    );
    await openMenu('Staff SRE');
    fireEvent.click(screen.getByRole('menuitem', { name: /delete/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(deleted).toEqual([]);
    expect(screen.getByText('Staff SRE')).toBeTruthy();
  });

  it('drops the card once the document is gone', async () => {
    /*
     * Dropped from the list rather than re-fetched: the server has already
     * removed it, so a re-list is the same answer one round trip later, and the
     * sidebar's count reads from this same state.
     */
    const deleted: string[] = [];
    renderResumes(
      stubClient({
        deleteRun: async (id) => {
          deleted.push(id);
        },
      }),
    );
    await openMenu('Staff SRE');
    fireEvent.click(screen.getByRole('menuitem', { name: /delete/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));

    await waitFor(() => expect(screen.queryByText('Staff SRE')).toBeNull());
    expect(deleted).toEqual(['run-2']);
    // The others stay.
    expect(screen.getByText('Platform Engineer')).toBeTruthy();
  });

  it('offers it for a run that never finished', async () => {
    // A failed or abandoned run is exactly the kind a candidate wants rid of;
    // refusing would leave documents with no way out of the library.
    renderResumes(stubClient());
    await openMenu('Platform Engineer');
    expect(screen.getByRole('menuitem', { name: /delete/i })).toBeTruthy();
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

  it('restores from the archived view, which the address holds', async () => {
    renderResumes(
      stubClient({
        listRuns: async () =>
          summaries.map((r, i) =>
            i === 0 ? { ...r, archived_at: '2026-09-01T00:00:00.000Z' } : r,
          ),
      }),
      '?view=archived',
    );
    const title = summaries[0].target_role as string;
    await screen.findByText(title);

    fireEvent.click(
      screen.getByRole('button', {
        name: new RegExp(`more for ${title}`, 'i'),
      }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: /restore/i }));
    await waitFor(() => expect(screen.queryByText(title)).toBeNull());
    expect(screen.getByText(/nothing archived/i)).toBeTruthy();
  });
});

describe('Resumes library — reading a long library', () => {
  const at = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
  const many = (count: number): RunSummary[] =>
    Array.from({ length: count }, (_, i) => ({
      run_id: `run-${i}`,
      created_at: at(i === 0 ? 0 : 90),
      target_role: `Role ${i}`,
      status: 'done' as const,
    }));

  beforeEach(() => localStorage.clear());

  it('switches to the list view and remembers it', async () => {
    const { container, unmount } = renderResumes(stubClient());
    await screen.findByText('Staff SRE');

    fireEvent.click(screen.getByRole('button', { name: 'List view' }));
    const open = screen.getByText('Staff SRE').closest('a');
    expect(open?.closest('.library-row')).toBeTruthy();
    expect(open?.getAttribute('href')).toBe('/resumes/run-2');
    expect(container.querySelector('.doc-card')).toBeNull();
    unmount();

    renderResumes(stubClient());
    await screen.findByText('Staff SRE');
    expect(
      screen
        .getByRole('button', { name: 'List view' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('opens a large library as a list', async () => {
    const { container } = renderResumes(
      stubClient({ listRuns: async () => many(9) }),
    );
    await screen.findByText('Role 0');
    expect(
      container.querySelectorAll('.library-row:not(.library-row--new)'),
    ).toHaveLength(9);
  });

  it('groups documents under their date, and shows no empty heading', async () => {
    renderResumes(stubClient({ listRuns: async () => many(2) }));
    await screen.findByText('Role 0');
    expect(screen.getByRole('heading', { name: /today/i })).toBeTruthy();
    expect(screen.getByRole('heading', { name: /earlier/i })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /this week/i })).toBeNull();
  });

  it('shows a status only when it asks for something', async () => {
    renderResumes(stubClient());
    await screen.findByText('Staff SRE');
    expect(screen.queryByText('Ready')).toBeNull();
    expect(screen.getByText('Needs answers')).toBeTruthy();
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

  it('opens the new-resume dialog naming the template, even on an empty library', async () => {
    arrive('?start=1&template=executive', true);
    expect(
      await screen.findByText(/starts with the executive template/i),
    ).toBeTruthy();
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

  it('drops a template the editor would refuse, and still opens', async () => {
    arrive('?start=1&template=nope');
    await screen.findByRole('button', { name: /blank/i });
    expect(screen.queryByText(/template, whichever way/i)).toBeNull();
  });
});
