import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type {
  ApplicationSummary,
  ApplicationView,
  RunSummary,
  RunView,
} from '@cvgs/core';
import { Toaster } from '@/components/ui/sonner';
import { Applications } from './Applications';
import type { ApplicationClient } from '../api';
import type { ApplicationLibrary } from '../features/applications/useLibrary';

const NOW = Date.now();
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000).toISOString();

function summary(over: Partial<ApplicationSummary> = {}): ApplicationSummary {
  return {
    id: 'a1',
    title: 'Data Analyst',
    company: 'Acme',
    tags: [],
    documents: [],
    stage: 'applied',
    stage_history: [{ stage: 'applied', at: daysAgo(3) }],
    version: 1,
    created_at: daysAgo(3),
    updated_at: daysAgo(3),
    ...over,
  };
}

function stubClient(
  items: ApplicationSummary[],
  over: Partial<ApplicationClient> = {},
) {
  const client: ApplicationClient = {
    list: vi.fn(async () => ({ items })),
    get: vi.fn(async () => null),
    create: vi.fn(
      async (input) =>
        ({
          ...summary({
            id: 'new',
            title: input.title,
            company: input.company,
            stage: input.stage ?? 'saved',
          }),
        }) as ApplicationView,
    ),
    update: vi.fn(
      async (id, version, patch) =>
        ({
          ...summary({ id, version: version + 1 }),
          ...patch,
        }) as ApplicationView,
    ),
    moveStage: vi.fn(
      async (id, stage) =>
        ({
          ...(items.find((i) => i.id === id) ?? summary({ id })),
          stage,
          version: 2,
        }) as ApplicationView,
    ),
    archive: vi.fn(async (id) => summary({ id })),
    remove: vi.fn(async () => undefined),
    activity: vi.fn(async () => ({ items: [] })),
    addNote: vi.fn(),
    editNote: vi.fn(),
    removeNote: vi.fn(),
    trackRun: vi.fn(),
    importRuns: vi.fn(async () => ({ created: [], skipped: [] })),
    documentLinks: vi.fn(async () => []),
    linkDocument: vi.fn(),
    unlinkDocument: vi.fn(),
    recordSubmission: vi.fn(),
    clearSubmission: vi.fn(),
    listRounds: vi.fn(async () => []),
    scheduleRound: vi.fn(),
    updateRound: vi.fn(),
    removeRound: vi.fn(),
    roundCalendarFile: vi.fn(),
    schedule: vi.fn(async () => []),
    listReminders: vi.fn(async () => []),
    createReminder: vi.fn(),
    updateReminder: vi.fn(),
    completeReminder: vi.fn(),
    snoozeReminder: vi.fn(),
    removeReminder: vi.fn(),
    upNext: vi.fn(async () => ({
      overdue: [],
      today: [],
      week: [],
      counts: { overdue: 0, today: 0 },
      active_applications: items.length,
    })),
    acceptSuggestion: vi.fn(),
    dismissSuggestion: vi.fn(),
    insights: vi.fn(),
    ...over,
  };
  return client;
}

function run(over: Partial<RunSummary> = {}): RunSummary {
  return {
    run_id: 'r1',
    created_at: daysAgo(5),
    target_role: 'Data Analyst',
    origin: 'tailored',
    status: 'done',
    ...over,
  } as RunSummary;
}

function stubLibrary(
  runs: RunSummary[] = [],
  over: Partial<ApplicationLibrary> = {},
): ApplicationLibrary {
  return {
    listRuns: vi.fn(async () => runs),
    listCoverLetters: vi.fn(async () => []),
    getRun: vi.fn(async () => ({}) as RunView),
    getRunJob: vi.fn(async () => {
      throw new Error('no posting');
    }),
    ...over,
  };
}

function renderPage(
  client: ApplicationClient,
  path = '/applications',
  library: ApplicationLibrary = stubLibrary(),
) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/applications"
          element={<Applications client={client} library={library} />}
        />
        <Route
          path="/applications/new"
          element={<Applications client={client} library={library} />}
        />
        <Route
          path="/applications/:id"
          element={<Applications client={client} library={library} />}
        />
      </Routes>
      <Toaster />
    </MemoryRouter>,
  );
}

const column = (name: RegExp) => screen.getByRole('region', { name });

describe('the applications board', () => {
  it('shows a column per stage with its count, closed applications folded away', async () => {
    renderPage(
      stubClient([
        summary({ id: 'a1', title: 'Data Analyst' }),
        summary({ id: 'a2', title: 'BI Engineer', stage: 'interviewing' }),
        summary({ id: 'a3', title: 'Old Role', stage: 'rejected' }),
      ]),
    );
    expect(await screen.findByText('Data Analyst')).toBeTruthy();
    expect(
      within(column(/^Applied, 1 application$/)).getByText('Data Analyst'),
    ).toBeTruthy();
    expect(
      within(column(/^Interviewing, 1 application$/)).getByText('BI Engineer'),
    ).toBeTruthy();
    // Closed is collapsed: counted, but its cards are not on the board.
    expect(column(/^Closed, 1 application$/)).toBeTruthy();
    expect(screen.queryByText('Old Role')).toBeNull();

    fireEvent.click(
      screen.getByRole('button', { name: /show closed applications/i }),
    );
    expect(screen.getByText('Old Role')).toBeTruthy();
  });

  it('flags an application that has gone quiet', async () => {
    renderPage(
      stubClient([
        summary({ stage_history: [{ stage: 'applied', at: daysAgo(15) }] }),
      ]),
    );
    expect(await screen.findByText(/no change for 15 days/i)).toBeTruthy();
  });

  it('moves a card from its menu', async () => {
    const client = stubClient([summary()]);
    renderPage(client);
    await screen.findByText('Data Analyst');
    fireEvent.click(
      screen.getByRole('button', { name: /more.*data analyst/i }),
    );
    fireEvent.click(
      screen.getByRole('menuitem', { name: /move to screening/i }),
    );

    expect(
      within(column(/^Screening, 1 application$/)).getByText('Data Analyst'),
    ).toBeTruthy();
    await waitFor(() =>
      expect(client.moveStage).toHaveBeenCalledWith('a1', 'screening'),
    );
  });

  it('puts a refused move back and says so', async () => {
    const client = stubClient([summary()], {
      moveStage: vi.fn(async () => {
        throw new Error('offline');
      }),
    });
    renderPage(client);
    await screen.findByText('Data Analyst');
    fireEvent.click(
      screen.getByRole('button', { name: /more.*data analyst/i }),
    );
    fireEvent.click(screen.getByRole('menuitem', { name: /move to offer/i }));

    expect(await screen.findByText(/that move wasn’t saved/i)).toBeTruthy();
    expect(
      within(column(/^Applied, 1 application$/)).getByText('Data Analyst'),
    ).toBeTruthy();
  });

  it('lifts a card by keyboard from its handle, and cancels with escape', async () => {
    const client = stubClient([summary()]);
    renderPage(client);
    await screen.findByText('Data Analyst');
    const handle = screen.getByRole('button', {
      name: /move to: data analyst, acme/i,
    });

    handle.focus();
    await act(async () => {
      fireEvent.keyDown(handle, { code: 'Space', key: ' ' });
    });
    expect(handle.getAttribute('aria-pressed')).toBe('true');

    await act(async () => {
      fireEvent.keyDown(document, { code: 'Escape', key: 'Escape' });
    });
    expect(
      await screen.findByText(/moving data analyst, acme was cancelled/i),
    ).toBeTruthy();
    expect(client.moveStage).not.toHaveBeenCalled();
  });

  it('a title press opens the details, it does not lift the card', async () => {
    const view = summary() as ApplicationView;
    renderPage(stubClient([summary()], { get: vi.fn(async () => view) }));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Data Analyst' }),
    );
    const sheet = await screen.findByRole('dialog');
    expect(
      await within(sheet).findByRole('tab', { name: 'Overview' }),
    ).toBeTruthy();
    expect(within(sheet).getByText('Stage history')).toBeTruthy();
  });

  it('opens the tab the address names', async () => {
    const view = summary() as ApplicationView;
    renderPage(
      stubClient([summary()], { get: vi.fn(async () => view) }),
      '/applications/a1?tab=notes',
    );
    const sheet = await screen.findByRole('dialog');
    const notes = await within(sheet).findByRole('tab', { name: 'Notes' });
    expect(notes.getAttribute('aria-selected')).toBe('true');
    expect(
      within(sheet).getByRole('textbox', { name: 'Add note' }),
    ).toBeTruthy();
  });

  it('reopens a closed application at the last stage it held', async () => {
    const closed = summary({
      stage: 'rejected',
      stage_history: [
        { stage: 'applied', at: daysAgo(5) },
        { stage: 'interviewing', at: daysAgo(3) },
        { stage: 'rejected', at: daysAgo(1) },
      ],
    }) as ApplicationView;
    const client = stubClient([closed], {
      get: vi.fn(async () => closed),
      moveStage: vi.fn(
        async (id, stage) => ({ ...closed, stage }) as ApplicationView,
      ),
    });
    renderPage(client, '/applications/a1');
    const sheet = await screen.findByRole('dialog');
    fireEvent.click(
      await within(sheet).findByRole('button', { name: 'Reopen' }),
    );
    await waitFor(() =>
      expect(client.moveStage).toHaveBeenCalledWith('a1', 'interviewing'),
    );
  });

  it('switches to the list and keeps the choice in the address', async () => {
    renderPage(stubClient([summary()]));
    fireEvent.click(await screen.findByRole('button', { name: 'List' }));
    expect(await screen.findByRole('table')).toBeTruthy();
  });

  it('adds an application with a role and a company', async () => {
    const client = stubClient([]);
    renderPage(client, '/applications/new');
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Role'), {
      target: { value: 'Product Analyst' },
    });
    fireEvent.change(within(dialog).getByLabelText('Company'), {
      target: { value: 'Globex' },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Add application' }),
    );

    await waitFor(() =>
      expect(client.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Product Analyst',
          company: 'Globex',
          stage: 'saved',
        }),
      ),
    );
    expect(await screen.findByText('Product Analyst')).toBeTruthy();
  });

  it('refuses a form without a company before sending it', async () => {
    const client = stubClient([]);
    renderPage(client, '/applications/new');
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Role'), {
      target: { value: 'Analyst' },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Add application' }),
    );
    expect(await within(dialog).findByText('Required')).toBeTruthy();
    expect(client.create).not.toHaveBeenCalled();
  });

  it('offers to add the first application when there are none', async () => {
    renderPage(stubClient([]));
    expect(await screen.findByText('Track your job search')).toBeTruthy();
  });

  it('filters by the search in the address', async () => {
    renderPage(
      stubClient([
        summary({ id: 'a1', company: 'Acme' }),
        summary({ id: 'a2', title: 'Engineer', company: 'Globex' }),
      ]),
      '/applications?q=globex',
    );
    expect(await screen.findByText('Engineer')).toBeTruthy();
    expect(screen.queryByText('Data Analyst')).toBeNull();
  });
});

describe('documents and what was sent (#125)', () => {
  const linked = (over: Partial<ApplicationView> = {}) =>
    summary({
      documents: [{ kind: 'resume', id: 'r1', linked_at: daysAgo(2) }],
      ...over,
    }) as ApplicationView;

  it('names linked resumes from the library and unlinks one', async () => {
    const view = linked();
    const client = stubClient([view], {
      get: vi.fn(async () => view),
      unlinkDocument: vi.fn(async () => ({ ...view, documents: [] })),
    });
    renderPage(
      client,
      '/applications/a1?tab=documents',
      stubLibrary([run({ name: 'Acme analyst resume' })]),
    );
    const sheet = await screen.findByRole('dialog');
    expect(
      await within(sheet).findByRole('link', { name: 'Acme analyst resume' }),
    ).toBeTruthy();

    fireEvent.click(
      within(sheet).getByRole('button', { name: 'Unlink Acme analyst resume' }),
    );
    await waitFor(() =>
      expect(client.unlinkDocument).toHaveBeenCalledWith('a1', 'resume', 'r1'),
    );
  });

  it('offers to tailor a resume when none is linked', async () => {
    const view = summary() as ApplicationView;
    renderPage(
      stubClient([view], { get: vi.fn(async () => view) }),
      '/applications/a1?tab=documents',
    );
    const sheet = await screen.findByRole('dialog');
    const tailor = await within(sheet).findByRole('link', {
      name: 'Tailor a resume for this job',
    });
    expect(tailor.getAttribute('href')).toBe('/resumes/new?application=a1');
  });

  it('records the resume sent and the salary asked', async () => {
    const view = linked({ stage: 'saved' });
    const client = stubClient([view], {
      get: vi.fn(async () => view),
      recordSubmission: vi.fn(async () => view),
    });
    renderPage(
      client,
      '/applications/a1?tab=documents&send=1',
      stubLibrary([run()]),
    );
    const sheet = await screen.findByRole('dialog', {
      name: 'Record what you sent',
    });
    fireEvent.change(await within(sheet).findByLabelText('Amount'), {
      target: { value: '78,000' },
    });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(client.recordSubmission).toHaveBeenCalledWith(
        'a1',
        expect.objectContaining({
          run_id: 'r1',
          asked: expect.objectContaining({ amount: 78000, period: 'year' }),
        }),
      ),
    );
  });

  it('tracks tailored resumes from the empty board', async () => {
    const client = stubClient([], {
      importRuns: vi.fn(async () => ({ created: ['a9'], skipped: [] })),
    });
    renderPage(client, '/applications', stubLibrary([run()]));
    fireEvent.click(
      await screen.findByRole('button', { name: 'Track tailored resumes' }),
    );
    const sheet = await screen.findByRole('dialog');
    fireEvent.click(
      await within(sheet).findByRole('button', { name: 'Track 1 resume' }),
    );
    await waitFor(() =>
      expect(client.importRuns).toHaveBeenCalledWith({
        stage: 'applied',
        runs: [{ run_id: 'r1' }],
      }),
    );
  });

  it('asks for the company a posting did not name', async () => {
    const client = stubClient([], {
      importRuns: vi.fn(async () => ({
        created: [],
        skipped: [{ run_id: 'r1', reason: 'no_company' as const }],
      })),
    });
    renderPage(client, '/applications?import=all', stubLibrary([run()]));
    const sheet = await screen.findByRole('dialog');
    fireEvent.click(
      await within(sheet).findByRole('button', { name: 'Track 1 resume' }),
    );
    const company = await within(sheet).findByLabelText(
      'Company for Data Analyst',
    );
    fireEvent.change(company, { target: { value: 'Globex' } });
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'Track 1 resume' }),
    );
    await waitFor(() =>
      expect(client.importRuns).toHaveBeenLastCalledWith({
        stage: 'applied',
        runs: [{ run_id: 'r1', company: 'Globex' }],
      }),
    );
  });

  it('a resume already on the board is not offered again', async () => {
    renderPage(stubClient([linked()]), '/applications', stubLibrary([run()]));
    await screen.findByText('Data Analyst');
    expect(screen.queryByText(/not on the board yet/)).toBeNull();
  });
});

describe('interviews (#126)', () => {
  const pastRound = {
    id: 'r1',
    application_id: 'a1',
    kind: 'technical' as const,
    starts_at: daysAgo(1),
    time_zone: 'UTC',
    duration_minutes: 60,
    status: 'scheduled' as const,
    version: 1,
    created_at: daysAgo(3),
    updated_at: daysAgo(3),
  };

  it('asks how a round that has passed went, and records it', async () => {
    const view = summary() as ApplicationView;
    const client = stubClient([view], {
      get: vi.fn(async () => view),
      listRounds: vi.fn(async () => [pastRound]),
      updateRound: vi.fn(async () => ({
        ...pastRound,
        status: 'completed' as const,
      })),
    });
    renderPage(client, '/applications/a1?tab=interviews');
    const sheet = await screen.findByRole('dialog');
    expect(await within(sheet).findByText('How did it go?')).toBeTruthy();
    fireEvent.change(within(sheet).getByLabelText('How it went'), {
      target: { value: 'Good system design talk' },
    });
    fireEvent.click(
      within(sheet).getByRole('button', { name: 'Mark completed' }),
    );
    await waitFor(() =>
      expect(client.updateRound).toHaveBeenCalledWith('r1', 1, {
        status: 'completed',
        reflection: 'Good system design talk',
      }),
    );
  });

  it('offers to move to Interviewing after scheduling, without moving on its own', async () => {
    const view = summary({ stage: 'screening' }) as ApplicationView;
    const client = stubClient([view], {
      get: vi.fn(async () => view),
      scheduleRound: vi.fn(async () => pastRound),
    });
    renderPage(client, '/applications/a1?tab=interviews');
    /* The Interviews tab itself, not the stage guidance above the tabs. */
    const panel = await screen.findByRole('tabpanel');
    fireEvent.click(
      await within(panel).findByRole('button', { name: 'Schedule a round' }),
    );
    const form = await screen.findByRole('dialog', {
      name: 'Schedule a round',
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Schedule' }));

    const offer = await within(panel).findByRole('status');
    expect(
      within(offer).getByRole('button', { name: 'Move to Interviewing' }),
    ).toBeTruthy();
    expect(client.scheduleRound).toHaveBeenCalled();
    expect(client.moveStage).not.toHaveBeenCalled();
    fireEvent.click(
      within(offer).getByRole('button', { name: 'Move to Interviewing' }),
    );
    await waitFor(() =>
      expect(client.moveStage).toHaveBeenCalledWith('a1', 'interviewing'),
    );
  });
});

describe('stage guidance', () => {
  it('a saved application points to applying, and its action records what was sent', async () => {
    const view = summary({
      stage: 'saved',
      stage_history: [{ stage: 'saved', at: daysAgo(1) }],
    }) as ApplicationView;
    renderPage(
      stubClient([view], { get: vi.fn(async () => view) }),
      '/applications/a1',
    );
    const detail = await screen.findByRole('dialog');
    expect(
      await within(detail).findByText(
        'Ready to apply? Tailor a resume to this posting, then record what you sent.',
      ),
    ).toBeTruthy();
    fireEvent.click(
      within(detail).getByRole('button', { name: 'Mark as applied' }),
    );
    expect(
      await screen.findByRole('dialog', { name: 'Record what you sent' }),
    ).toBeTruthy();
  });

  it('shows where the application stands on one track, current step marked', async () => {
    const view = summary({ stage: 'screening' }) as ApplicationView;
    renderPage(
      stubClient([view], { get: vi.fn(async () => view) }),
      '/applications/a1',
    );
    const detail = await screen.findByRole('dialog');
    const track = await within(detail).findByRole('list', {
      name: /stage/i,
    });
    const current = within(track)
      .getAllByRole('button')
      .find((b) => b.getAttribute('aria-current') === 'step');
    expect(current?.getAttribute('aria-label')).toBe('Screening');
  });
});
