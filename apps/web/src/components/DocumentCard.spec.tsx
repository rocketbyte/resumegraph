import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DEFAULT_TEMPLATE_ID, type RunSummary } from '@cvgs/core';
import { TEMPLATE_THUMBS } from '../features/template/thumbnails.js';
import { DocumentCard } from './DocumentCard.js';

/**
 * A card draws the resume's own template, and draws it the way the chooser does.
 *
 * The assertion is a comparison against `TEMPLATE_THUMBS` rather than against
 * any class name inside a miniature. That is deliberate: the requirement is
 * "the same drawing the chooser shows", so the test states exactly that and
 * stays true when a template is restyled. A test that reached for
 * `.thumb__crest` would be asserting Cobalt's current markup, which is a
 * different and much more breakable claim.
 */
const run = (over: Partial<RunSummary> = {}): RunSummary => ({
  run_id: 'run-1',
  created_at: '2026-08-18T10:00:00.000Z',
  target_role: 'Senior Backend Engineer',
  status: 'done',
  ...over,
});

const cardPreview = (summary: RunSummary) => {
  const { container } = render(
    <MemoryRouter>
      <DocumentCard run={summary} />
    </MemoryRouter>,
  );
  return container.querySelector('.doc-card__preview');
};

const thumbFor = (id: keyof typeof TEMPLATE_THUMBS) => {
  const Thumb = TEMPLATE_THUMBS[id];
  return render(<Thumb />).container.innerHTML;
};

describe('DocumentCard', () => {
  it('draws the template the resume is presented in', () => {
    const preview = cardPreview(run({ template_id: 'cobalt' }));
    expect(preview?.innerHTML).toContain(thumbFor('cobalt'));
  });

  it('tells one template from another', () => {
    // The point of the whole change: two resumes in a library must not look
    // identical. Without this, rendering the default for everything would pass
    // the test above for a run that happened to be Harvard.
    const cobalt = cardPreview(run({ template_id: 'cobalt' }))?.innerHTML;
    const executive = cardPreview(
      run({ run_id: 'run-2', template_id: 'executive' }),
    )?.innerHTML;

    expect(cobalt).not.toEqual(executive);
  });

  it('draws the default for a resume nobody has designed', () => {
    // Not a blank frame: such a resume already renders and exports through the
    // catalog's default, so this is what it would print as. It is also the
    // branch taken against a server too old to send the field.
    const preview = cardPreview(run({ template_id: undefined }));

    expect(preview?.innerHTML).toContain(thumbFor(DEFAULT_TEMPLATE_ID));
    expect(preview?.innerHTML).not.toBe('');
  });

  it('shows no resume text — the miniature is drawn from the id alone', () => {
    const preview = cardPreview(run({ template_id: 'meridian' }));

    // The miniatures are boxes: no text node at all. Anything here would have
    // come from the run, and a listing that renders a candidate's words is the
    // disclosure this design exists to avoid.
    expect(preview?.textContent?.trim()).toBe('');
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

  it('is a button beside the card link, never inside it', () => {
    render(
      <MemoryRouter>
        <DocumentCard run={run()} />
      </MemoryRouter>,
    );
    const trigger = screen.getByRole('button', { name: /more for/i });

    // The assertion that keeps the markup valid: no ancestor anchor.
    expect(trigger.closest('a')).toBeNull();
  });

  it('names the resume it belongs to', () => {
    // A library is a page of identical dot buttons otherwise.
    render(
      <MemoryRouter>
        <DocumentCard run={run()} />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('button', { name: /more for senior backend engineer/i }),
    ).toBeTruthy();
  });

  it('offers the editor, which the list has no other route to', () => {
    const { menu } = openMenu(run({ status: 'done' }));
    const edit = within(menu).getByRole('menuitem', { name: 'Edit' });
    expect(edit.getAttribute('href')).toBe('/resumes/run-1/editor');
  });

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

  it('offers the posting while the interview is still waiting', () => {
    // The state where reading the posting matters most: the candidate is
    // deciding what else to tell us about themselves.
    const { menu } = openMenu(run({ status: 'awaiting_answers' }));
    expect(
      within(menu).getByRole('menuitem', { name: /job posting/i }),
    ).toBeTruthy();
  });

  it('offers no posting for a document started from a blank page', () => {
    /*
     * ABSENT, not disabled. The editor below is listed-and-disabled because
     * that gap closes when the run finishes; this one never does, and an item
     * captioned "never" is worse than no item.
     */
    const { menu } = openMenu(run({ origin: 'scratch' }));
    expect(
      within(menu).queryByRole('menuitem', { name: /job posting/i }),
    ).toBeNull();
  });

  it('reads an absent origin as tailored, like every other surface', () => {
    const { menu } = openMenu(run({ origin: undefined }));
    expect(
      within(menu).getByRole('menuitem', { name: /job posting/i }),
    ).toBeTruthy();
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

  it('closes on Escape', () => {
    openMenu(run());
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('stays shut until it is asked for', () => {
    // It must not add links to the card by existing — the library's routing
    // assertions count every link on the page.
    render(
      <MemoryRouter>
        <DocumentCard run={run()} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('menu')).toBeNull();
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

  it('titles a named document with its name', () => {
    renderCard(run({ name: 'Acme, second attempt' }));
    expect(screen.getByText('Acme, second attempt')).toBeTruthy();
    /* The name OVERRIDES the derived title; it does not replace the posting the
       document still reports. */
    expect(screen.queryByText('Senior Backend Engineer')).toBeNull();
  });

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

  it('never calls a from-scratch document tailored', () => {
    renderCard(run({ origin: 'scratch', target_role: undefined }));
    expect(screen.queryByText(/tailored/i)).toBeNull();
  });

  it('shows no match score for a document started from a blank page', () => {
    /*
     * A match score measures a resume AGAINST a posting, and there is no
     * posting here. The absence is deliberate rather than incidental: nothing
     * scores a document the candidate wrote themselves, so the corner is empty
     * rather than holding a number that would mean nothing.
     */
    renderCard(
      run({
        origin: 'scratch',
        target_role: undefined,
        match_score: undefined,
        match_score_after: undefined,
      }),
    );
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it('still titles a tailored document by its role', () => {
    renderCard(run());
    expect(screen.getByText('Senior Backend Engineer')).toBeTruthy();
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

  it('offers no cover letter for a document with no posting', () => {
    renderCard(blank());
    expect(screen.queryByText('Write letter')).toBeNull();
  });

  it('offers tailoring instead', () => {
    renderCard(blank());
    expect(screen.getByText('Tailor to job')).toBeTruthy();
  });

  it('still offers a cover letter for a document tailored to a posting', () => {
    renderCard(run({ origin: 'tailored' }));
    expect(screen.getByText('Write letter')).toBeTruthy();
    expect(screen.queryByText('Tailor to job')).toBeNull();
  });

  it('offers neither on a document that is not finished', () => {
    /* Nothing to write a letter from, and nothing to tailor. */
    renderCard(blank({ status: 'awaiting_answers' }));
    expect(screen.queryByText('Tailor to job')).toBeNull();
    expect(screen.queryByText('Write letter')).toBeNull();
  });

  it('asks for the posting before it goes anywhere', () => {
    renderCard(blank());

    fireEvent.click(screen.getByRole('button', { name: /Tailor .* to a job/ }));

    expect(screen.getByLabelText('Job posting')).toBeTruthy();
    /* Billable, unlike every other control on this card, and said before it is
       spent rather than discovered on the bill. */
    expect(screen.getByText(/Uses 1 resume from your allowance/)).toBeTruthy();
  });

  it('wears the same action styling as the cover-letter link', () => {
    /* One slot, one look. The two actions are different elements — a link to a
       destination, a button that must ask for the posting first — and the card
       must not show that difference. */
    const { container: blankCard } = render(
      <MemoryRouter>
        <DocumentCard run={blank()} />
      </MemoryRouter>,
    );
    const { container: tailoredCard } = render(
      <MemoryRouter>
        <DocumentCard run={run({ origin: 'tailored' })} />
      </MemoryRouter>,
    );

    expect(blankCard.querySelector('button.doc-card__cover')).toBeTruthy();
    expect(tailoredCard.querySelector('a.doc-card__cover')).toBeTruthy();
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
