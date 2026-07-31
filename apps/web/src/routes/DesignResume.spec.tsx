import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type {
  PutPresentationRequest,
  ResumePresentation,
  RunView,
  UsageView,
} from '@cvgs/core';
import type { AccountClient, ResumeClient } from '../api.js';
import { DesignResume } from './DesignResume.js';

/**
 * `/resumes/:id/design`.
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

function clients(
  run: Partial<RunView>,
  opts: { plan?: UsageView['plan']; failSave?: boolean } = {},
) {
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

function renderRoute(
  run: Partial<RunView>,
  opts: { plan?: UsageView['plan']; failSave?: boolean } = {},
) {
  const { client, account, saved } = clients(run, opts);
  const view = render(
    <MemoryRouter initialEntries={['/resumes/r1/design']}>
      <Routes>
        <Route
          path="/resumes/:id/design"
          element={<DesignResume client={client} accountClient={account} />}
        />
      </Routes>
    </MemoryRouter>,
  );
  return { ...view, saved };
}

/** The Save button, once the document has actually registered as changed. */
async function readySaveButton(): Promise<HTMLButtonElement> {
  const button = screen.getByRole('button', {
    name: 'Save',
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

describe('the designer route', () => {
  it('renders the run in a template with the picker beside it', async () => {
    renderRoute({ result: RESUME });

    expect(await screen.findByText('Harvard')).toBeTruthy();
    expect(screen.getByText('Designed NestJS microservices.')).toBeTruthy();
    expect(screen.getByLabelText('Resume templates')).toBeTruthy();
  });

  it('starts clean, so Save is not offered until something changes', async () => {
    renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    expect(screen.getByText('All changes saved.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save' })).toHaveProperty(
      'disabled',
      true,
    );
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
    expect(await screen.findByText('Saved.')).toBeTruthy();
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
    expect(screen.getByText('All changes saved.')).toBeTruthy();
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
    expect(await screen.findByText('Unsaved changes.')).toBeTruthy();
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

  it('offers no designer for a run with no tailored resume', async () => {
    renderRoute({ status: 'writing', result: undefined });

    expect(await screen.findByText(/nothing to design yet/)).toBeTruthy();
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
      <MemoryRouter initialEntries={['/resumes/r1/design']}>
        <Routes>
          <Route
            path="/resumes/:id/design"
            element={<DesignResume client={client} />}
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText(/Couldn’t load this resume/)).toBeTruthy();
  });
});

describe('the export entitlement', () => {
  it('offers the export on a plan that includes it', async () => {
    renderRoute({ result: RESUME }, { plan: 'pro' });
    expect(await screen.findByText(/Print \/ Save as PDF/)).toBeTruthy();
  });

  it('routes an unentitled account to the plan rather than blocking silently', async () => {
    renderRoute({ result: RESUME }, { plan: 'free' });

    const link = await screen.findByText(/included from Starter/);
    expect(link.getAttribute('href')).toBe('/plans?plan=starter');
    expect(screen.queryByText(/Print \/ Save as PDF/)).toBeNull();
  });

  it('does not gate editing', async () => {
    renderRoute({ result: RESUME }, { plan: 'free' });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /Remove bullet/);
    click(await screen.findByLabelText('Remove bullet 2'));

    expect(await readySaveButton()).toBeTruthy();
    expect(screen.getByText('Unsaved changes.')).toBeTruthy();
  });
});
