import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { resolveTemplates } from '@cvgs/core';
import type {
  PutPresentationRequest,
  ResumePresentation,
  RunView,
  UsageView,
} from '@cvgs/core';
import type { AccountClient, ResumeClient, TemplateClient } from '../api.js';
import { EditResume } from './EditResume.js';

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
async function selectField(text: string | RegExp, reveals: RegExp) {
  await waitFor(() => {
    fireEvent.mouseDown(screen.getByText(text));
    // `getAllBy`: a selected list reveals several controls, and `getBy` would
    // throw on the multiple match rather than report the field as selected.
    expect(screen.getAllByLabelText(reveals).length).toBeGreaterThan(0);
  });
}
const click = (el: Element | HTMLElement) =>
  act(() => {
    fireEvent.click(el);
  });

describe('the editor route', () => {
  it('renders the run in a template with the chooser beside it', async () => {
    renderRoute({ result: RESUME });

    expect(await screen.findByText('Harvard')).toBeTruthy();
    expect(screen.getByText('Designed NestJS microservices.')).toBeTruthy();
    expect(screen.getByLabelText('Resume templates')).toBeTruthy();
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

    await selectField('Improved API security.', /Remove bullet/);
    click(await screen.findByLabelText('Remove bullet 2'));

    click(await readySaveButton());

    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]).toEqual({
      template_id: 'harvard',
      edits: [
        {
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
        edits: [{ path: 'headline', value: 'Staff Engineer' }],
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

    await selectField('Improved API security.', /Remove bullet/);
    click(await screen.findByLabelText('Remove bullet 2'));

    await readySaveButton();
    click(screen.getByRole('button', { name: /Harvard/ }));

    expect(screen.queryByText('Improved API security.')).toBeNull();
    expect(screen.getByText('Designed NestJS microservices.')).toBeTruthy();
    expect(await readySaveButton()).toBeTruthy();
  });

  it('reports a failed save and keeps the edits', async () => {
    renderRoute({ result: RESUME }, { failSave: true });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /Remove bullet/);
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

    const link = screen.getByText(/See plans/);
    expect(link.getAttribute('href')).toBe('/plans?plan=starter');
    expect(screen.queryByText('PDF')).toBeNull();
  });

  it('does not gate editing', async () => {
    renderRoute({ result: RESUME }, { plan: 'free' });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /Remove bullet/);
    click(await screen.findByLabelText('Remove bullet 2'));

    expect(await readySaveButton()).toBeTruthy();
  });
});

describe('the editor names itself consistently', () => {
  it('is called the editor, not the designer', async () => {
    renderRoute({ result: RESUME });
    await screen.findByText('Harvard');
    expect(screen.queryByText('Design')).toBeNull();
  });

  it('shows the document without a title block or a duplicate back link', async () => {
    // The complaint this change exists for: four bands of chrome above the
    // document. The shell's own bar already carries the way out.
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    expect(screen.queryByText('Back to the resume')).toBeNull();
    expect(container.querySelector('.section__head')).toBeNull();
  });

  it('puts save and download in the same bar as the formatting controls', async () => {
    renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    const bar = screen.getByRole('toolbar', { name: 'Formatting' });
    expect(bar.querySelector('[aria-label="Bold"]')).toBeTruthy();
    expect(within(bar).getByRole('button', { name: /sav/i })).toBeTruthy();
    expect(within(bar).getByRole('button', { name: /Download/ })).toBeTruthy();
  });
});

describe('the template rail', () => {
  it('reads choose → describe → reassure, the last one closed', async () => {
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    const rail = container.querySelector('.rail') as HTMLElement;
    const order = Array.from(
      rail.querySelectorAll('.rail__grid, .rail__desc, .rail__ats-panel'),
    ).map((el) => el.className.split(' ')[0]);
    expect(order).toEqual(['rail__grid', 'rail__desc', 'rail__ats-panel']);
    // Read once per account, and the rail's longest block — so it waits to be
    // asked. The rail's own suite asserts what opening it shows.
    expect(rail.querySelector('details')?.open).toBe(false);
  });

  it('marks the selected template and describes that one', async () => {
    const { container } = renderRoute({ result: RESUME });
    const card = await screen.findByRole('button', { name: /Harvard/ });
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
