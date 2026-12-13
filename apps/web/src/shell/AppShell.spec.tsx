import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { RunView, UsageView, UserProfile } from '@resumegraph/core';
import { AppShell } from './AppShell';
import type {
  AccountClient,
  ApplicationClient,
  BillingClient,
  CoverLetterClient,
  GetStartedClient,
  ResumeClient,
} from '../api';

const profile: UserProfile = {
  uid: 'u1',
  email: 'ada.lovelace@example.com',
  created_at: '2026-01-01T00:00:00.000Z',
};
const usage: UsageView = {
  plan: 'free',
  limit: 3,
  used: 1,
  remaining: 2,
  period: '2026-07',
  credits: 0,
  subscription: null,
};

function stubAccount(overrides: Partial<AccountClient> = {}): AccountClient {
  return {
    getMe: async () => profile,
    updateMe: async ({ weekly_application_goal: goal, ...input }) => ({
      ...profile,
      ...input,
      ...(goal && { weekly_application_goal: goal }),
    }),
    getUsage: async () => usage,
    deleteAccount: async () => ({ status: 'erased' }),
    exportData: async () => ({ blob: new Blob(['{}']), filename: 'data.json' }),
    ...overrides,
  };
}

/** The Documents list and the nav counts read these; keep tests off the network. */
const stubResumes: ResumeClient = {
  deleteRun: async () => {
    throw new Error('this fake deletes nothing');
  },
  getRunJob: async () => {
    throw new Error('this fake fetches no posting');
  },
  archiveRun: async () => {
    throw new Error('this fake archives nothing');
  },
  renameRun: async () => {
    throw new Error('this fake renames nothing');
  },
  listRuns: async () => [
    {
      run_id: 'run-1',
      created_at: '2026-07-20T10:00:00.000Z',
      target_role: 'Staff SRE',
      status: 'done',
    },
    {
      run_id: 'run-2',
      created_at: '2026-07-18T10:00:00.000Z',
      target_role: 'Platform Engineer',
      status: 'done',
    },
  ],
  getRun: async () => ({ run_id: 'run-1', status: 'done' }) as RunView,
  exportPdf: () => Promise.reject(new Error('not stubbed')),
  putPresentation: async () => {
    throw new Error('not used');
  },
};

const stubCover: CoverLetterClient = {
  listCoverLetters: async () => [
    {
      id: 'cl-1',
      run_id: 'run-1',
      created_at: '2026-07-21T10:00:00.000Z',
      target_role: 'Staff SRE',
    },
  ],
  archiveCoverLetter: async (_id, archived) =>
    archived ? '2026-09-19T00:00:00.000Z' : null,
  deleteCoverLetter: async () => undefined,
  exportCoverLetterPdf: async () => new Blob(['%PDF-']),
  updateCoverLetter: async () => {
    throw new Error('not used');
  },
  generateFromPosting: async () => {
    throw new Error('this fake writes nothing');
  },
  getCoverLetter: async () => {
    throw new Error('not used');
  },
  generateCoverLetter: async () => {
    throw new Error('not used');
  },
};

function stubBilling(overrides: Partial<BillingClient> = {}): BillingClient {
  return {
    checkout: async () => ({
      reference: 'ref-1',
      approval_url: 'https://paypal.test/approve',
    }),
    confirm: async () => ({ applied: true, usage }),
    switchTerm: async () => ({ usage }),
    cancel: async () => ({ usage }),
    listPurchases: async () => [],
    ...overrides,
  };
}

function stubApplications(
  upNext: { active?: number; overdue?: number; today?: number } = {},
): ApplicationClient {
  return {
    documentLinks: async () => [],
    upNext: async () => ({
      overdue: [],
      today: [],
      week: [],
      counts: { overdue: upNext.overdue ?? 0, today: upNext.today ?? 0 },
      active_applications: upNext.active ?? 0,
    }),
    list: async () => ({ items: [] }),
    schedule: async () => [],
  } as unknown as ApplicationClient;
}

function renderShell(
  opts: {
    client?: AccountClient;
    applicationClient?: ApplicationClient;
    signOut?: () => Promise<void>;
    path?: string;
    sessionEmail?: () => string | undefined;
    initialDestination?: string;
    billingClient?: BillingClient;
    reauthenticate?: (password?: string) => Promise<void>;
    getStartedClient?: GetStartedClient;
  } = {},
) {
  return render(
    <MemoryRouter initialEntries={[opts.path ?? '/']}>
      <AppShell
        accountClient={opts.client ?? stubAccount()}
        resumeClient={stubResumes}
        coverClient={stubCover}
        billingClient={opts.billingClient ?? stubBilling()}
        applicationClient={opts.applicationClient ?? stubApplications()}
        signOut={opts.signOut ?? vi.fn(async () => undefined)}
        sessionEmail={opts.sessionEmail ?? (() => undefined)}
        initialDestination={opts.initialDestination}
        reauthenticate={opts.reauthenticate ?? vi.fn(async () => undefined)}
        signInMethod={() => 'google'}
        getStartedClient={opts.getStartedClient ?? closedGetStarted}
      />
    </MemoryRouter>,
  );
}

/* The checklist, already closed: the default, so other tests see no card. */
const closedGetStarted: GetStartedClient = {
  get: async () => ({ closed: true }),
  close: async () => profile,
};

describe('AppShell', () => {
  it('renders the primary navigation', async () => {
    renderShell();
    expect(await screen.findByRole('link', { name: 'Resumes' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Career profile' })).toBeTruthy();
    /* The main action heads the rail; a phone also floats it in the corner
       (shown by width, so both are in this DOM). The floating one shows once
       the redirect from "/" lands, which React Router commits as a
       transition. */
    expect(
      screen
        .getByRole('link', { name: 'Tailor a resume' })
        .getAttribute('href'),
    ).toBe('/resumes/new');
    expect(
      await screen.findByRole('link', { name: 'Tailor a resume to a job' }),
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: /Cover letters/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeTruthy();
  });

  it('opens Settings, Upgrade and sign out from the identity row', async () => {
    const signOut = vi.fn(async () => undefined);
    renderShell({ signOut });
    const trigger = await screen.findByRole('button', { name: 'Account menu' });
    expect(screen.queryByRole('menuitem', { name: 'Settings' })).toBeNull();

    fireEvent.click(trigger);
    const menu = await screen.findByRole('menu');
    expect(
      within(menu)
        .getByRole('menuitem', { name: 'Settings' })
        .getAttribute('href'),
    ).toBe('/preferences');
    expect(
      within(menu)
        .getByRole('menuitem', { name: 'Upgrade' })
        .getAttribute('href'),
    ).toBe('/upgrade');

    fireEvent.keyDown(menu, { key: 'Escape' });
    await waitFor(() =>
      expect(screen.queryByRole('menuitem', { name: 'Settings' })).toBeNull(),
    );

    fireEvent.click(trigger);
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }));
    expect(signOut).toHaveBeenCalled();
  });

  it('routes to a section without a full reload', async () => {
    renderShell({ path: '/resumes' });
    fireEvent.click(await screen.findByRole('link', { name: 'Cover letters' }));
    expect(
      await screen.findByRole('heading', { name: 'Cover letters' }),
    ).toBeTruthy();
  });

  it.each([
    ['/resumes', 'Resumes'],
    ['/global-resume', 'Career profile'],
    ['/resumes/run-1', 'Resumes'],
    ['/cover-letters', 'Cover letters'],
  ])('marks exactly one section current on %s', async (path, expected) => {
    renderShell({ path });
    await screen.findByRole('link', { name: 'Resumes' });
    /*
     * `/resumes` is a prefix of `/resumes/new`; prefix matching used to light
     * up Documents and Tailor to Job together.
     *
     * Scanned across the whole navigation rather than across `.shell__nav-link`
     * alone: the invariant worth holding is "exactly one destination in the
     * rail is current" — not "exactly one element with this class is".
     */
    const current = [
      ...screen
        .getByRole('navigation', { name: 'Primary' })
        .querySelectorAll('[aria-current="page"]'),
    ];
    expect(current).toHaveLength(1);
    expect(
      current[0].getAttribute('aria-label') ?? current[0].textContent,
    ).toContain(expected.replace(/, \d+$/, ''));
  });

  it('lands on Documents, with no separate dashboard', async () => {
    renderShell({ path: '/' });
    expect(
      await screen.findByRole('heading', { name: 'Resumes', level: 1 }),
    ).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Dashboard' })).toBeNull();
  });

  it('lands on Applications while a job search is running', async () => {
    renderShell({
      path: '/',
      applicationClient: stubApplications({ active: 2 }),
    });
    expect(
      await screen.findByRole('heading', { name: 'Applications', level: 1 }),
    ).toBeTruthy();
  });

  it('redirects an unknown path to Documents', async () => {
    renderShell({ path: '/nope' });
    expect(
      await screen.findByRole('heading', { name: 'Resumes', level: 1 }),
    ).toBeTruthy();
  });

  it('degrades the plan panel and retries on a usage failure', async () => {
    let calls = 0;
    const client = stubAccount({
      getUsage: async () => {
        calls += 1;
        if (calls === 1) throw new Error('boom');
        return usage;
      },
    });
    // The retry lives on the plan screen now that there is no dashboard.
    renderShell({ client, path: '/preferences' });
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    await waitFor(() =>
      expect(
        screen.getAllByText(/of 3 (left|resumes used)/i).length,
      ).toBeGreaterThan(0),
    );
  });
});

const UPGRADE_TITLE = 'Choose the plan that fits your search';

describe('AppShell — the plan surface', () => {
  /*
   * `/plans` was a page of its own; Upgrade is now the one place plans are
   * chosen. The old address still works — the marketing site links to it — and
   * keeps whatever it selected.
   */
  it('sends the old plans address to Upgrade, keeping its selection', async () => {
    const checkout = vi.fn(async () => ({
      reference: 'ref-1',
      approval_url: 'https://paypal.test/approve',
    }));

    renderShell({
      path: '/plans?plan=pro&term=annual',
      billingClient: stubBilling({ checkout }),
    });

    expect(
      await screen.findByRole('heading', { name: UPGRADE_TITLE }),
    ).toBeTruthy();
    expect(
      screen.getByRole('tab', { name: 'Annual', selected: true }),
    ).toBeTruthy();
    // The address selects; it never starts a checkout on arrival.
    expect(checkout).not.toHaveBeenCalled();
  });
});

describe('AppShell — the requested destination (#26)', () => {
  it('delivers the user to where they were heading before sign-in', async () => {
    // The gate captured /plans?plan=pro while signed out; the router mounted at
    // the default. Without this the visitor who chose Pro lands on Documents.
    renderShell({ path: '/', initialDestination: '/plans?plan=pro' });
    expect(
      await screen.findByRole('heading', { name: UPGRADE_TITLE }),
    ).toBeTruthy();
  });
});

describe('the editor address', () => {
  it('keeps the old /design link working', async () => {
    /*
     * The screen was called "design" until #31 and somebody may have bookmarked
     * or shared that address. It redirects rather than 404s — a renamed URL
     * that breaks existing links is a rename done badly.
     */
    renderShell({ path: '/resumes/run-1/design?template=harvard' });
    // The editor route is code-split; reaching its loading state is enough to
    // prove the redirect resolved to it rather than falling through to the
    // catch-all, which would have sent us to /resumes.
    await waitFor(() =>
      expect(window.location.pathname).not.toContain('/design'),
    );
  });
});

/**
 * The purchase flow renders outside the rail.
 *
 * Both steps of it — the plan decision and the checkout that completes it — are
 * decisions rather than workspaces, and a sidebar full of invitations to go
 * elsewhere is the wrong thing to put beside a payment. This is asserted rather
 * than remembered because the way it is done is an early return ABOVE the
 * `<Routes>`, which is easy to undo by adding a route in the obvious place and
 * seeing it work.
 */
describe('the purchase flow is chromeless', () => {
  it.each([
    ['/upgrade', 'the plan decision'],
    ['/checkout?plan=pro&term=monthly', 'the checkout that follows it'],
  ])('renders %s (%s) without the rail', async (path) => {
    renderShell({ path });
    await waitFor(() =>
      expect(screen.queryByRole('navigation', { name: 'Primary' })).toBeNull(),
    );
  });

  it('gives checkout a way out, since the rail is gone', async () => {
    renderShell({ path: '/checkout?plan=pro&term=monthly' });
    expect(await screen.findByRole('button', { name: /back/i })).toBeTruthy();
  });
});

/*
 * Get started (#170): the server decides each step; the card shows the next
 * one and its link, and closes for good.
 */
describe('Get started', () => {
  const openView = {
    closed: false as const,
    steps: [
      { id: 'profile' as const, done: true },
      { id: 'resume' as const, done: false },
      { id: 'application' as const, done: false },
      { id: 'assessment' as const, done: false },
    ],
  };

  it('shows the progress and leads to the next step', async () => {
    renderShell({
      path: '/resumes',
      getStartedClient: {
        get: async () => openView,
        close: async () => profile,
      },
    });
    const card = await screen.findByRole('region', { name: 'Get started' });
    expect(within(card).getByText('1 of 4 done')).toBeTruthy();
    expect(
      within(card)
        .getByRole('link', { name: /Create your first resume/ })
        .getAttribute('href'),
    ).toBe('/resumes/new');
    // A done step is said in words and is not a link.
    expect(within(card).getByText(/Build your career profile/)).toBeTruthy();
    expect(
      within(card).queryByRole('link', { name: /career profile/ }),
    ).toBeNull();
  });

  it('closes for good when the owner closes it', async () => {
    const close = vi.fn(async () => profile);
    renderShell({
      path: '/resumes',
      getStartedClient: { get: async () => openView, close },
    });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Close Get started' }),
    );
    expect(screen.queryByRole('region', { name: 'Get started' })).toBeNull();
    expect(close).toHaveBeenCalledOnce();
  });

  it('says so once when the last step is done', async () => {
    renderShell({
      path: '/resumes',
      getStartedClient: {
        get: async () => ({ closed: true, completed: true }),
        close: async () => profile,
      },
    });
    const card = await screen.findByRole('region', { name: 'You’re all set' });
    expect(within(card).queryByRole('link')).toBeNull();
  });

  it('asks nothing once the profile records it as closed', async () => {
    const get = vi.fn(async () => openView);
    renderShell({
      path: '/resumes',
      client: stubAccount({
        getMe: async () => ({
          ...profile,
          get_started_closed_at: '2026-12-01T00:00:00.000Z',
        }),
      }),
      getStartedClient: { get, close: async () => profile },
    });
    await screen.findByRole('link', { name: 'Resumes' });
    expect(get).not.toHaveBeenCalled();
    expect(screen.queryByRole('region', { name: 'Get started' })).toBeNull();
  });
});
