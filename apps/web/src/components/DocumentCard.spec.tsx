import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { RunSummary } from '@resumegraph/core';
import { DocumentCard } from './DocumentCard.js';

const run = (over: Partial<RunSummary> = {}): RunSummary => ({
  run_id: 'run-1',
  created_at: '2026-08-18T10:00:00.000Z',
  target_role: 'Senior Backend Engineer',
  status: 'done',
  ...over,
});

describe('DocumentCard', () => {
  /*
   * The card shows the resume itself (`library-real-thumbnails`), and fetches
   * it only once the card is on screen: a library of fifty resumes must not
   * read fifty documents to draw the handful in view.
   */
  it('draws its own resume, fetched only once the card is on screen', async () => {
    let reveal = () => undefined as void;
    let observed = false;
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(cb: IntersectionObserverCallback) {
          reveal = () =>
            cb(
              [{ isIntersecting: true } as IntersectionObserverEntry],
              this as unknown as IntersectionObserver,
            );
        }
        observe() {
          observed = true;
        }
        disconnect() {
          observed = false;
        }
      },
    );
    const getRun = vi.fn(async () => ({
      run_id: 'run-1',
      status: 'done',
      result: {
        resume_object: {
          name: 'Ada Lovelace',
          contact: {},
          links: [],
          summary: 'Engineer.',
          skills: [],
          experience: [],
          education: [],
          certifications: [],
        },
        changes: [],
        answer_placements: [],
        still_missing: [],
      },
    }));
    const { container } = render(
      <MemoryRouter>
        <DocumentCard run={run()} reader={{ getRun } as never} />
      </MemoryRouter>,
    );
    const preview = () =>
      container.querySelector('[data-slot=card-preview]') as HTMLElement;
    // The thumbnail arrives lazily; once it watches the card, it waits.
    await waitFor(() => expect(observed).toBe(true));
    expect(getRun).not.toHaveBeenCalled();

    act(() => reveal());

    await waitFor(() =>
      expect(preview().textContent).toContain('Ada Lovelace'),
    );
    expect(getRun).toHaveBeenCalledWith('run-1');
    vi.unstubAllGlobals();
  });
});

/*
 * The overflow menu, and the reason the card's markup changed to hold it.
 *
 * `<a>` may not contain interactive content. The card used to be a link wrapped
 * around everything, so a button inside it was markup browsers resolve by
 * guessing — and the guess is usually "follow the link", which would have made
 * the dots open the resume. The link is the title now, stretched over the card
 * by a pseudo-element, and the button is its sibling.
 */
describe('DocumentCardMenu', () => {
  const openMenu = (summary: RunSummary) => {
    const { container } = render(
      <MemoryRouter>
        <DocumentCard run={summary} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: /more for/i }));
    return { container, menu: screen.getByRole('menu') };
  };

  it('sends an unfinished interview back into the flow', () => {
    const { menu } = openMenu(run({ status: 'awaiting_answers' }));
    const cont = within(menu).getByRole('menuitem', {
      name: /continue interview/i,
    });
    expect(cont.getAttribute('href')).toBe('/resumes/run-1/interview');
  });

  it('offers the posting the resume was written for', () => {
    /*
     * A link to the preview with the posting open, not a second dialog on the
     * library. The view already exists and its open state is already in the
     * URL, so the menu asks for it by address.
     */
    const { menu } = openMenu(run({ status: 'done' }));
    const job = within(menu).getByRole('menuitem', { name: /job posting/i });
    expect(job.getAttribute('href')).toBe('/resumes/run-1?job');
  });

  it('lists the editor as unavailable rather than hiding it', () => {
    /*
     * `DownloadMenu`'s rule for `.docx`, applied here: naming a gap is cheaper
     * than having it discovered. A candidate who cannot edit yet learns why in
     * a second instead of hunting for the entry.
     */
    const { menu } = openMenu(run({ status: 'awaiting_answers' }));
    const edit = within(menu).getByRole('menuitem', { name: /^Edit/ });

    expect(edit.getAttribute('href')).toBeNull();
    expect(edit.getAttribute('aria-disabled')).toBe('true');
    expect(edit.textContent).toMatch(/after the interview/i);
  });
});

/**
 * What a card SAYS a document is.
 *
 * Two kinds of document were drawn as one kind of card, distinguishable only by
 * what was missing from one of them — no role in the title, no score in the
 * corner — so telling them apart meant noticing an absence. The TITLE is what
 * tells them apart now: a badge saying "From scratch" was tried beside the
 * status and removed, having wrapped to two lines in the card's footer to
 * repeat what the title already said.
 */
describe('DocumentCard — what the document is', () => {
  const renderCard = (summary: RunSummary) =>
    render(
      <MemoryRouter>
        <DocumentCard run={summary} />
      </MemoryRouter>,
    );

  it('titles an unnamed from-scratch document by its date, not "Untitled"', () => {
    /*
     * The defect this change exists for: every such document was called
     * "Untitled resume" permanently, so three of them were three identical
     * cards a candidate could not tell apart.
     */
    renderCard(run({ origin: 'scratch', target_role: undefined }));
    expect(screen.queryByText('Untitled resume')).toBeNull();
    expect(screen.getByText(/^Resume — /)).toBeTruthy();
  });
});

/**
 * Which ONE action a card offers, and why it depends on the document.
 *
 * "Write letter" used to be offered on every finished document, including ones
 * started from a blank page — which cannot have a letter written from them,
 * because a letter is grounded in the posting a resume was written against and
 * in the interview answers behind it. Pressing it carried the candidate to the
 * letters screen to choose a job that does not exist.
 */
describe('DocumentCard — the action that suits the document', () => {
  const renderCard = (summary: RunSummary) =>
    render(
      <MemoryRouter>
        <DocumentCard run={summary} />
      </MemoryRouter>,
    );

  const blank = (over: Partial<RunSummary> = {}) =>
    run({ origin: 'scratch', target_role: undefined, ...over });

  it('offers tailoring instead', () => {
    renderCard(blank());
    expect(screen.getByText('Tailor to job')).toBeTruthy();
  });

  it('will not start without a whole posting', () => {
    renderCard(blank());
    fireEvent.click(screen.getByRole('button', { name: /Tailor .* to a job/ }));

    const start = screen.getByRole('button', {
      name: 'Start tailoring',
    }) as HTMLButtonElement;
    expect(start.disabled).toBe(true);

    fireEvent.change(screen.getByLabelText('Job posting'), {
      target: { value: 'Senior Backend Engineer at Globex.' },
    });
    expect(start.disabled).toBe(true);

    fireEvent.change(screen.getByLabelText('Job posting'), {
      target: { value: 'Senior Backend Engineer at Globex. '.repeat(6) },
    });
    expect(start.disabled).toBe(false);
  });
});
