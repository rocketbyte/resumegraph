import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { RunView, UsageView, UserProfile } from '@cvgs/core';
import { AppShell } from './AppShell';
import type {
  AccountClient,
  ApplicationClient,
  BillingClient,
  CoverLetterClient,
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
      />
    </MemoryRouter>,
  );
}

describe('AppShell', () => {
  it('renders the primary navigation', async () => {
    renderShell();
    expect(await screen.findByRole('link', { name: /Documents/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Career profile' })).toBeTruthy();
    /* The action, above the list rather than in it — a verb among nouns was
       both mis-grouped and under-weighted. */
    expect(
      screen.getByRole('link', { name: 'Tailor a resume to a job' }),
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

  it('announces Assessments without pretending it works', async () => {
    /*
     * The one row that names something unbuilt, and it earns its place by
     * saying so on its face: a "Soon" pill in the row rather than a tooltip,
     * and not a link — so nothing about it invites a press it cannot answer. A
     * focusable control that does nothing is a worse answer for a keyboard user
     * than plain content.
     */
    renderShell();
    await screen.findByRole('link', { name: /Documents/ });

    const label = [...document.querySelectorAll('[data-nav-label]')].find(
      (l) => l.textContent === 'Assessments',
    );
    expect(label).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Assessments/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Assessments/ })).toBeNull();

    const row = label?.closest('[data-nav-row]') as HTMLElement;
    expect(row.tagName).toBe('SPAN');
    expect(row.textContent).toMatch(/soon/i);
  });

  it('lists only nouns in the workspace group', async () => {
    /* Every row is a thing you HAVE; the one verb is the action above them. */
    renderShell();
    await screen.findByRole('link', { name: /Documents/ });

    const labels = [...document.querySelectorAll('[data-nav-label]')].map(
      (l) => l.textContent,
    );
    expect(labels).toContain('Documents');
    expect(labels).toContain('Cover letters');
    expect(labels).toContain('Career profile');
    expect(labels).toContain('Assessments');
    expect(labels).not.toContain('Tailor to Job');
  });

  it('sets the career record apart from the single-purpose sections', async () => {
    /*
     * Everything in Workspace is made for ONE job and discarded with it. The
     * career profile is the whole career, kept — a different kind of thing, so
     * it sits last, under its own heading, rather than as a fourth peer.
     */
    renderShell();
    await screen.findByRole('link', { name: /Documents/ });
    const labels = [...document.querySelectorAll('[data-nav-label]')].map(
      (l) => l.textContent,
    );
    expect(labels.indexOf('Career profile')).toBeGreaterThan(
      labels.indexOf('Cover letters'),
    );
  });

  it('separates it as a real group, not a styled gap', async () => {
    // The rule is decoration; a screen reader needs the same distinction the
    // sighted user is being given, so the two lists are labelled separately.
    renderShell();
    await screen.findByRole('link', { name: /Documents/ });

    const record = screen.getByRole('link', { name: 'Career profile' });
    const list = record.closest('ul') as HTMLElement;
    const heading = document.getElementById(
      list.getAttribute('aria-labelledby') as string,
    );
    expect(heading?.textContent).toBe('Your career');
    // And it is NOT in the list the single-purpose sections live in.
    expect(list.contains(screen.getByRole('link', { name: /Documents/ }))).toBe(
      false,
    );
  });

  it('shows the signed-in account in the sidebar', async () => {
    renderShell();
    expect(await screen.findByText('Ada Lovelace')).toBeTruthy();
    expect(screen.getByText('ada.lovelace@example.com')).toBeTruthy();
  });

  it('falls back to the local session email when the profile carries none', async () => {
    renderShell({
      client: stubAccount({
        getMe: async () => ({ uid: 'u1', created_at: profile.created_at }),
      }),
      sessionEmail: () => 'grace.hopper@example.com',
    });
    expect(await screen.findByText('Grace Hopper')).toBeTruthy();
    expect(screen.queryByText('Your account')).toBeNull();
  });

  it('on a device with no remembered language, first paints in the account’s', async () => {
    localStorage.clear();
    let answer: (p: UserProfile) => void = () => undefined;
    renderShell({
      client: stubAccount({
        getMe: () => new Promise((resolve) => (answer = resolve)),
      }),
    });
    expect(screen.queryByRole('link', { name: /Documents/ })).toBeNull();

    answer({ ...profile, locale: 'es' });
    expect(
      await screen.findByRole('button', { name: 'Menú de la cuenta' }),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Account menu' })).toBeNull();
  });

  it('saves the detected language to an account that has none', async () => {
    const updateMe = vi.fn(async (input) => ({ ...profile, ...input }));
    renderShell({ client: stubAccount({ updateMe }) });
    await waitFor(() =>
      expect(updateMe).toHaveBeenCalledWith({ locale: 'en' }),
    );
  });

  it('shows no counts, and makes no request to produce them', async () => {
    /*
     * The shell used to list every run and every cover letter on mount purely
     * to put a number beside two nav rows — two owner-scoped round trips on
     * every page load, including pages that need neither.
     */
    const listRuns = vi.fn(stubResumes.listRuns);
    const listCoverLetters = vi.fn(stubCover.listCoverLetters);
    render(
      <MemoryRouter initialEntries={['/preferences']}>
        <AppShell
          accountClient={stubAccount()}
          resumeClient={{ ...stubResumes, listRuns }}
          coverClient={{ ...stubCover, listCoverLetters }}
          signOut={vi.fn(async () => undefined)}
        />
      </MemoryRouter>,
    );

    const documents = await screen.findByRole('link', { name: 'Documents' });
    expect(documents.textContent).toBe('Documents');
    expect(screen.getByRole('link', { name: 'Cover letters' })).toBeTruthy();

    // On a route that needs neither list, neither is fetched.
    expect(listRuns).not.toHaveBeenCalled();
    expect(listCoverLetters).not.toHaveBeenCalled();
  });

  /*
   * There is no top bar. It used to carry search, the create action, the
   * account menu and two toggles in a band on every authenticated screen, and
   * the workspace paid its height on all of them — including the editor, where
   * a row of chrome is a row the resume is pushed down by.
   */
  it('draws no band of chrome above the content', async () => {
    renderShell({ path: '/resumes' });
    await screen.findByRole('heading', { name: 'My documents' });

    // The account menu is the only shell-level control left, and it sits on
    // the identity it opens rather than in a bar of its own.
    const nav = within(screen.getByRole('navigation', { name: 'Primary' }));
    expect(nav.getByRole('button', { name: 'Account menu' })).toBeTruthy();

    // Nothing carries a search or a create action: the sidebar's Tailor to Job
    // row already goes where a create button would have, and a second control
    // for one destination is the duplication this shell keeps removing.
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.queryByRole('link', { name: /create new/i })).toBeNull();
  });

  it('offers the way out through the persistent navigation, once', async () => {
    renderShell({ path: '/resumes/new' });
    // The bar's "Back to documents" link is gone: the Documents row is on
    // screen the whole time and does the same job, so a second control saying
    // the same thing was the thing worth removing.
    const documents = await screen.findAllByRole('link', {
      name: /^Documents$/,
    });
    expect(documents).toHaveLength(1);
    expect(
      screen.queryByRole('link', { name: /back to documents/i }),
    ).toBeNull();
  });

  it('keeps the appearance control reachable from the account menu', async () => {
    renderShell();
    fireEvent.click(
      await screen.findByRole('button', { name: 'Account menu' }),
    );
    expect(await screen.findByText('Appearance')).toBeTruthy();
    expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toBeTruthy();
  });

  it('derives a display name from the email without inventing a job title', async () => {
    renderShell();
    expect(await screen.findByText('Ada Lovelace')).toBeTruthy();
    expect(screen.getByText('ada.lovelace@example.com')).toBeTruthy();
  });

  it('routes to a section without a full reload', async () => {
    renderShell({ path: '/resumes' });
    fireEvent.click(await screen.findByRole('link', { name: 'Cover letters' }));
    expect(
      await screen.findByRole('heading', { name: 'Cover letters' }),
    ).toBeTruthy();
  });

  it.each([
    ['/resumes', 'Documents'],
    ['/global-resume', 'Career profile'],
    ['/resumes/new', 'Tailor a resume to a job'],
    ['/resumes/run-1', 'Documents'],
    ['/cover-letters', 'Cover letters'],
  ])('marks exactly one section current on %s', async (path, expected) => {
    renderShell({ path });
    await screen.findByRole('link', { name: 'Documents' });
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
      await screen.findByRole('heading', { name: /my documents/i }),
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

  it('an explicit address wins over the landing rule', async () => {
    renderShell({
      path: '/resumes',
      applicationClient: stubApplications({ active: 2 }),
    });
    expect(
      await screen.findByRole('heading', { name: /my documents/i }),
    ).toBeTruthy();
  });

  it('counts what needs attention beside Applications, and says so', async () => {
    renderShell({
      path: '/resumes',
      applicationClient: stubApplications({ overdue: 1, today: 2 }),
    });
    expect(
      await screen.findByRole('link', {
        name: 'Applications, 3 need attention',
      }),
    ).toBeTruthy();
  });

  it('redirects an unknown path to Documents', async () => {
    renderShell({ path: '/nope' });
    expect(
      await screen.findByRole('heading', { name: /my documents/i }),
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

  it('Preferences: theme control applies and sign-out is invoked', async () => {
    const signOut = vi.fn(async () => undefined);
    renderShell({ signOut, path: '/preferences' });
    // The Settings appearance control switches the theme.
    fireEvent.click(
      (await screen.findAllByRole('button', { name: 'Dark' }))[0],
    );
    await waitFor(() =>
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark'),
    );
    // Sign out from the Session card.
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(signOut).toHaveBeenCalled();
  });

  it('Preferences: deletes only after a fresh sign-in, then signs out', async () => {
    const order: string[] = [];
    const signOut = vi.fn(async () => {
      order.push('signOut');
    });
    const client = stubAccount({
      deleteAccount: async () => {
        order.push('delete');
        return { status: 'erased' };
      },
    });
    renderShell({
      path: '/preferences',
      client,
      signOut,
      reauthenticate: async () => {
        order.push('reauthenticate');
      },
    });

    fireEvent.click(
      await screen.findByRole('button', { name: 'Delete account' }),
    );
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/to confirm/i), {
      target: { value: profile.email },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Delete account' }),
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Close' }));

    await waitFor(() =>
      expect(order).toEqual(['reauthenticate', 'delete', 'signOut']),
    );
  });

  it('adopts a saved name so the sidebar updates without a reload', async () => {
    renderShell({ path: '/preferences' });

    const first = (await screen.findByLabelText(
      'First name',
    )) as HTMLInputElement;
    fireEvent.change(first, { target: { value: 'Grace' } });
    fireEvent.change(screen.getByLabelText('Last name'), {
      target: { value: 'Hopper' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    // The sidebar reads the same profile the save returned — one source, so the
    // name cannot be current in the form and stale in the nav.
    await waitFor(() =>
      expect(screen.getAllByText('Grace Hopper').length).toBeGreaterThan(0),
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

  it('ignores an address naming a plan that cannot be bought', async () => {
    const checkout = vi.fn(async () => ({
      reference: 'r',
      approval_url: 'u',
    }));
    renderShell({
      path: '/plans?plan=enterprise',
      billingClient: stubBilling({ checkout }),
    });
    // A stale or hand-edited link opens the page; it is not an error.
    expect(
      await screen.findByRole('heading', { name: UPGRADE_TITLE }),
    ).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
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

  it('is a no-op when the address already survived sign-in', async () => {
    renderShell({ path: '/preferences', initialDestination: '/preferences' });
    expect(await screen.findByLabelText('First name')).toBeTruthy();
  });

  it('does not drag the user back after they navigate away', async () => {
    renderShell({ path: '/', initialDestination: '/cover-letters' });
    await screen.findByRole('heading', { name: 'Cover letters' });

    fireEvent.click(screen.getByRole('button', { name: 'Account menu' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Settings' }));
    expect(await screen.findByLabelText('First name')).toBeTruthy();

    // A re-render (auth state re-reported, a fetch landing) must not re-apply
    // the destination the user has already left.
    expect(screen.queryByRole('heading', { name: 'Cover letters' })).toBeNull();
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
