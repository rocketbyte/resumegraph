import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { cheapestPlanGranting, resolveTemplates } from '@cvgs/core';
import type {
  PutPresentationRequest,
  ResumePresentation,
  RunView,
  UsageView,
} from '@cvgs/core';
import type { AccountClient, ResumeClient, TemplateClient } from '../api.js';
import { EditResume } from './EditResume.js';
import { preloadEditingLayer } from '@cvgs/resume-templates';

/**
 * `/resumes/:id/editor`.
 *
 * The properties defended here are the ones a candidate would feel: their
 * typing is not lost when they change template, a failed save does not also
 * lose the work, and an unfinished run does not open an editor over nothing.
 */

const RESUME: RunView['result'] = {
  resume_object: {
    name: 'Starlin Gil Cruz',
    contact: { email: 'me@example.com' },
    links: [],
    headline: 'Senior Software Engineer',
    summary: 'Ten years building backend platforms.',
    skills: [{ category: 'Backend', items: ['Node.js'] }],
    experience: [
      {
        company: 'Doral Health',
        title: 'Senior Software Engineer',
        start: '2024-02',
        end: 'Present',
        bullets: ['Designed NestJS microservices.', 'Improved API security.'],
        tech: [],
      },
    ],
    education: [],
    certifications: [],
  },
  changes: [],
  answer_placements: [],
  still_missing: [],
};

function usage(plan: UsageView['plan']): UsageView {
  return {
    plan,
    limit: 3,
    used: 0,
    remaining: 3,
    period: '2026-07',
    credits: 0,
    subscription: null,
  };
}

interface Opts {
  plan?: UsageView['plan'];
  failSave?: boolean;
  templates?: TemplateClient['listTemplates'];
}

function clients(run: Partial<RunView>, opts: Opts = {}) {
  const saved: PutPresentationRequest[] = [];
  const client: ResumeClient = {
    listRuns: async () => [],
    getRun: async () => ({ run_id: 'r1', status: 'done', ...run }) as RunView,
    putPresentation: async (_runId, req) => {
      saved.push(req);
      if (opts.failSave) throw new Error('nope');
      return {
        ...req,
        updated_at: '2026-07-31T00:00:00Z',
      } as ResumePresentation;
    },
  };
  const account: AccountClient = {
    getMe: async () => ({ uid: 'u1' }) as never,
    updateMe: async () => ({ uid: 'u1' }) as never,
    getUsage: async () => usage(opts.plan ?? 'pro'),
  };
  return { client, account, saved };
}

function renderRoute(run: Partial<RunView>, opts: Opts = {}) {
  const { client, account, saved } = clients(run, opts);
  const templates: TemplateClient = {
    listTemplates: opts.templates ?? (async () => resolveTemplates()),
  };
  const view = render(
    <MemoryRouter initialEntries={['/resumes/r1/editor']}>
      <Routes>
        <Route
          path="/resumes/:id/editor"
          element={
            <EditResume
              client={client}
              accountClient={account}
              templateClient={templates}
            />
          }
        />
      </Routes>
    </MemoryRouter>,
  );
  return { ...view, saved };
}

/** The Save button, once the document has actually registered as changed. */
async function readySaveButton(): Promise<HTMLButtonElement> {
  // The save control's accessible name IS its state — "Save changes", "Saving…",
  // "All changes saved", "Couldn't save — try again" — since the bar no longer
  // carries a status sentence. Every one of them contains "sav".
  const button = screen.getByRole('button', {
    name: /sav/i,
  }) as HTMLButtonElement;
  await waitFor(() => expect(button.disabled).toBe(false));
  return button;
}

/**
 * Select a field the way the browser does — Craft.js binds selection to
 * `mousedown`, not `click` — retrying until the editing controls appear.
 *
 * The retry is not paranoia: an inline `ref` callback is re-invoked on every
 * render, so Craft briefly detaches and reattaches its handlers, and a synthetic
 * event dispatched into that window is dropped. A real user cannot hit it (their
 * click lands on a settled DOM, and a missed one is simply clicked again), but a
 * test firing at machine speed on a loaded CI runner hits it often enough to
 * matter.
 */
/*
 * Fetch the editing layer once, before any test reaches for a control.
 *
 * It is behind a dynamic import — `template-rendering` requires the read-only
 * document not to carry it — and under a full parallel run the loader took
 * longer than the waits allowed, so the suite failed on machine load rather
 * than on anything about the code. The editor does this on mount for the same
 * reason; here it makes the timings deterministic.
 */
beforeAll(() => preloadEditingLayer());

async function selectField(text: string | RegExp, reveals: RegExp) {
  await waitFor(
    () => {
      fireEvent.mouseDown(screen.getByText(text));
      // `getAllBy`: a selected list reveals several controls, and `getBy` would
      // throw on the multiple match rather than report the field as selected.
      expect(screen.getAllByLabelText(reveals).length).toBeGreaterThan(0);
    },
    /*
     * Far longer than the default second, because the editing layer arrives
     * through a dynamic import — `document-collections` (#57) keeps it out of
     * the read-only bundle — and the first test in a file pays for loading it,
     * on a machine that may be running six other projects' suites at the time.
     *
     * `waitFor` polls, so a generous ceiling costs nothing when the chunk is
     * quick; it only stops the suite failing on load rather than on code.
     */
    { timeout: 15000 },
  );
}
const click = (el: Element | HTMLElement) =>
  act(() => {
    fireEvent.click(el);
  });

describe('the editor route', () => {
  it('renders the run in a template with its controls beside it', async () => {
    renderRoute({ result: RESUME });

    expect(await screen.findByText('Harvard')).toBeTruthy();
    expect(screen.getByText('Designed NestJS microservices.')).toBeTruthy();
    // The rail stopped being a template chooser and became the document's
    // control column (#47), so it is named for what it now holds.
    expect(screen.getByLabelText('Document controls')).toBeTruthy();
  });

  it('starts clean, so Save is not offered until something changes', async () => {
    renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    expect(
      screen.getByRole('button', { name: /all changes saved/i }),
    ).toHaveProperty('disabled', true);
  });

  it('reports unsaved changes and saves only the overlay', async () => {
    const { saved } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    click(await screen.findByLabelText('Remove bullet 2'));

    click(await readySaveButton());

    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]).toEqual({
      template_id: 'harvard',
      edits: [
        {
          kind: 'set',
          path: 'experience.0.bullets',
          value: ['Designed NestJS microservices.'],
        },
      ],
      // The style is always concrete so the toolbar always has state to show;
      // these values are the template's own, so saving them changes nothing.
      style: { font: 'helvetica', ink: 'ink', scale: 1 },
      formats: [],
    });
    // Saved: the control has no work left, and says so.
    expect(
      await screen.findByRole('button', { name: /all changes saved/i }),
    ).toHaveProperty('disabled', true);
  });

  it('opens a designed resume with its stored edits already applied', async () => {
    renderRoute({
      result: RESUME,
      presentation: {
        template_id: 'harvard',
        edits: [{ kind: 'set', path: 'headline', value: 'Staff Engineer' }],
        updated_at: '2026-07-30T00:00:00Z',
      },
    });

    expect(await screen.findByText('Staff Engineer')).toBeTruthy();
    // Already saved — the stored overlay is not a pending change.
    expect(
      screen.getByRole('button', { name: /all changes saved/i }),
    ).toHaveProperty('disabled', true);
  });

  it('keeps unsaved typing when the template changes', async () => {
    // The overlay names resume fields, not template structure, so a switch
    // re-projects the same edits rather than migrating anything.
    renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    click(await screen.findByLabelText('Remove bullet 2'));

    await readySaveButton();
    // Editing a line brought the Style tab forward (#48), so the chooser is one
    // tab away — which is the feature working, not the test working around it.
    click(screen.getByRole('tab', { name: 'Templates' }));
    click(
      screen
        .getAllByRole('button')
        .find((b) => b.classList.contains('tcard')) as HTMLElement,
    );

    expect(screen.queryByText('Improved API security.')).toBeNull();
    expect(screen.getByText('Designed NestJS microservices.')).toBeTruthy();
    expect(await readySaveButton()).toBeTruthy();
  });

  it('reports a failed save and keeps the edits', async () => {
    renderRoute({ result: RESUME }, { failSave: true });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    click(await screen.findByLabelText('Remove bullet 2'));
    click(await readySaveButton());

    expect(await screen.findByText(/Couldn’t save/)).toBeTruthy();
    expect(screen.getByText('Designed NestJS microservices.')).toBeTruthy();
  });

  it('offers no editor for a run with no tailored resume', async () => {
    renderRoute({ status: 'writing', result: undefined });

    expect(await screen.findByText(/nothing to edit yet/)).toBeTruthy();
    expect(screen.queryByLabelText('Resume templates')).toBeNull();
  });

  it('says so when the run cannot be loaded', async () => {
    const client: ResumeClient = {
      listRuns: async () => [],
      getRun: async () => {
        throw new Error('nope');
      },
      putPresentation: async () => {
        throw new Error('unreachable');
      },
    };
    render(
      <MemoryRouter initialEntries={['/resumes/r1/editor']}>
        <Routes>
          <Route
            path="/resumes/:id/editor"
            element={<EditResume client={client} />}
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText(/Couldn’t load this resume/)).toBeTruthy();
  });
});

describe('the export entitlement', () => {
  it('offers the formats the product can produce', async () => {
    renderRoute({ result: RESUME }, { plan: 'pro' });
    click(await screen.findByRole('button', { name: /Download/ }));

    expect(screen.getByText('PDF')).toBeTruthy();
    expect(screen.getByText('Plain text (.txt)')).toBeTruthy();
  });

  it('lists the format it cannot produce, disabled rather than hidden', async () => {
    // A candidate whose employer wants Word learns it here, instead of
    // searching the UI, then the docs, then support.
    renderRoute({ result: RESUME }, { plan: 'pro' });
    click(await screen.findByRole('button', { name: /Download/ }));

    const word = screen.getByText('Word (.docx)').closest('button');
    expect(word).toHaveProperty('disabled', true);
    expect(screen.getByText(/Not available yet/)).toBeTruthy();
  });

  it('routes an unentitled account to the plan rather than blocking silently', async () => {
    renderRoute({ result: RESUME }, { plan: 'free' });
    click(await screen.findByRole('button', { name: /Download/ }));

    /*
     * Both the wording and the destination come from the catalog. Hard-coding
     * `?plan=starter` here is what kept a link to a retired, unbuyable plan
     * passing its own test.
     */
    const unlock = cheapestPlanGranting('template_export')!;
    const link = screen.getByText(new RegExp(`See ${unlock.details.name}`));
    expect(link.getAttribute('href')).toBe(`/upgrade?plan=${unlock.id}`);
    expect(screen.queryByText('PDF')).toBeNull();
  });

  it('does not gate editing', async () => {
    renderRoute({ result: RESUME }, { plan: 'free' });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    click(await screen.findByLabelText('Remove bullet 2'));

    expect(await readySaveButton()).toBeTruthy();
  });
});

describe('the editor names itself consistently', () => {
  it('is called the editor, not the designer', async () => {
    renderRoute({ result: RESUME });
    await screen.findByText('Harvard');
    expect(screen.queryByText('Design')).toBeNull();
    expect(screen.queryByText('Designer')).toBeNull();
  });

  it('shows the document without a title block or a duplicate back link', async () => {
    // The complaint this change exists for: four bands of chrome above the
    // document. The shell's own bar already carries the way out.
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    expect(screen.queryByText('Back to the resume')).toBeNull();
    expect(container.querySelector('.section__head')).toBeNull();
  });

  it('keeps save and download together, at the foot of the control panel', async () => {
    /*
     * Rewritten three times, and the reason it keeps moving is worth recording.
     * #47 emptied the editor's bar down to the two verbs; #48 moved those into
     * the SHELL's top bar and deleted the bar outright; the shell then stopped
     * drawing a top bar at all, which left the requirement pointing at
     * somewhere that does not exist. They moved into the panel holding every
     * other control that acts on this document — first at its head, where they
     * sat inside the scrolling region and travelled off the top of a long Style
     * panel, and now pinned to its foot, outside the scroller.
     *
     * What survives every rewrite is the part that was always the point: the
     * two actions stay together, and nothing else joins them.
     */
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    const save = screen.getByRole('button', { name: /sav/i });
    const download = screen.getByRole('button', { name: /Download/ });
    // Adjacent, not merely both present: the download control brings its own
    // menu wrapper, so they are siblings rather than sharing a parent element.
    expect(save.nextElementSibling?.contains(download)).toBe(true);

    // In the panel, below the controls, and OUTSIDE the region that scrolls —
    // an action that scrolls out of its own panel is one you go looking for.
    const panel = screen.getByRole('region', { name: 'Document controls' });
    expect(panel.contains(save)).toBe(true);
    const tabs = screen.getAllByRole('tab')[0];
    expect(
      tabs.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(panel.querySelector('.side-panel__body')?.contains(save)).toBe(
      false,
    );

    // The editor still draws no bar of its own, and needs none from the shell.
    expect(container.querySelector('.fmt')).toBeNull();
    expect(
      screen.queryByRole('toolbar', { name: 'Document actions' }),
    ).toBeNull();
  });

  it('still announces the save state from its new location', async () => {
    /*
     * The assertion that was missing while this control moved three times.
     * Save state is carried by the control's own tone and accessible name —
     * both visual — so a live region is what keeps it from being a purely
     * visual signal, and relocating a control is exactly the change that
     * quietly leaves the live region behind.
     */
    renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    const panel = screen.getByRole('region', { name: 'Document controls' });
    const live = panel.querySelector('[role="status"]') as HTMLElement;
    expect(live).toBeTruthy();

    // It says what the control says, rather than drifting into its own wording.
    const save = screen.getByRole('button', { name: /sav/i });
    expect(live.textContent).toBe(save.getAttribute('aria-label'));
  });

  it('offers one control per action — no print beside the PDF, and no email', async () => {
    /*
     * The reference this panel was modelled on offers Download, Print and
     * Email. This product's page-accurate PDF IS the print path, so both would
     * be two controls for one action; and there is no email feature at all,
     * which `template-editing` already forbids advertising.
     */
    renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    expect(screen.queryByRole('button', { name: /print/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /email/i })).toBeNull();
  });

  it('reaches the controls without tabbing through the document', async () => {
    /*
     * The panel follows the résumé in the markup so that reading order, tab
     * order and visual order agree — which puts every editable field between a
     * keyboard and the controls. This is the way back.
     */
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    const skip = screen.getByRole('link', {
      name: /skip to document controls/i,
    });
    const panel = screen.getByRole('region', { name: 'Document controls' });
    expect(skip.getAttribute('href')).toBe(`#${panel.id}`);
    // A focus target, or the link lands somewhere focus cannot follow.
    expect(panel.getAttribute('tabindex')).toBe('-1');

    // The skip link comes first; the panel comes after the document.
    const canvas = container.querySelector('.designer__canvas') as HTMLElement;
    expect(
      canvas.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('puts no instructional line above the document', async () => {
    // The guidance for formatting a line now sits in the rail's section, where
    // the controls appear — so the line between the bar and the document that
    // used to explain it is gone.
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    expect(container.querySelector('.designer__hint')).toBeNull();
    expect(screen.queryByText(/then format it above/i)).toBeNull();
    // …and the instruction itself is in the rail, not above the canvas.
    const rail = container.querySelector('.rail') as HTMLElement;
    expect(within(rail).getByText(/click any line/i)).toBeTruthy();
  });
});

describe('the template rail', () => {
  it('reads choose → describe → reassure, the last one closed', async () => {
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    const rail = container.querySelector('.rail') as HTMLElement;
    const order = Array.from(
      rail.querySelectorAll('.rail__grid, .rail__desc'),
    ).map((el) => el.className.split(' ')[0]);
    expect(order).toEqual(['rail__grid', 'rail__desc']);
    // The reassurance no longer occupies the rail at all (#48): the panel is
    // gone and the guarantees sit behind each card's badge. The rail's own
    // suite asserts what operating it shows.
    expect(rail.querySelector('details')).toBeNull();
    expect(rail.querySelector('.tcard__cols')).toBeTruthy();
  });

  it('marks the selected template and describes that one', async () => {
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');
    // Scoped to the card: each card now also carries a badge button naming its
    // template, so `/Harvard/` alone matches two controls.
    const card = screen
      .getAllByRole('button')
      .find((b) => b.classList.contains('tcard')) as HTMLElement;
    expect(card.getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('.rail__desc')?.textContent).toMatch(
      /single-column/i,
    );
  });

  it('renders the catalog when the templates request fails', async () => {
    // The editor has to open either way; an empty rail is not a fallback.
    renderRoute(
      { result: RESUME },
      { templates: () => Promise.reject(new Error('offline')) },
    );
    expect(await screen.findByText('Harvard')).toBeTruthy();
  });

  it('renders the served list, in the served order', async () => {
    renderRoute(
      { result: RESUME },
      {
        templates: async () => [
          {
            id: 'harvard' as const,
            name: 'Harvard',
            description: 'Served description.',
            page: 'letter',
            columns: 1,
            ats: ['Single column'],
            badge: 'Popular',
          },
        ],
      },
    );
    expect(await screen.findByText('Popular')).toBeTruthy();
    expect(screen.getByText('Served description.')).toBeTruthy();
  });
});
