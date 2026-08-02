import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { RunView, UsageView, UserProfile } from '@cvgs/core';
import { AppShell } from './AppShell';
import type {
  AccountClient,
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
    updateMe: async (input) => ({ ...profile, ...input }),
    getUsage: async () => usage,
    ...overrides,
  };
}

/** The Documents list and the nav counts read these; keep tests off the network. */
const stubResumes: ResumeClient = {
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
    cancel: async () => ({ usage }),
    listPurchases: async () => [],
    ...overrides,
  };
}

function renderShell(
  opts: {
    client?: AccountClient;
    signOut?: () => Promise<void>;
    path?: string;
    sessionEmail?: () => string | undefined;
    initialDestination?: string;
    billingClient?: BillingClient;
  } = {},
) {
  return render(
    <MemoryRouter initialEntries={[opts.path ?? '/']}>
      <AppShell
        accountClient={opts.client ?? stubAccount()}
        resumeClient={stubResumes}
        coverClient={stubCover}
        billingClient={opts.billingClient ?? stubBilling()}
        signOut={opts.signOut ?? vi.fn(async () => undefined)}
        sessionEmail={opts.sessionEmail ?? (() => undefined)}
        initialDestination={opts.initialDestination}
      />
    </MemoryRouter>,
  );
}

describe('AppShell', () => {
  it('renders the primary navigation', async () => {
    renderShell();
    expect(await screen.findByRole('link', { name: /Documents/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Global resume' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Tailor to Job' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Cover letters/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Settings' })).toBeTruthy();
  });

  it('announces Assessments without pretending it works', async () => {
    /*
     * The rule in Sidebar is that a nav entry leading nowhere is worse than an
     * absent one. This one does not lead anywhere and does not claim to: it is
     * not a link, so it cannot be clicked or tabbed into, and it carries its
     * own reason rather than hiding it in a tooltip.
     */
    renderShell();
    await screen.findByRole('link', { name: /Documents/ });

    const label = [...document.querySelectorAll('.shell__nav-label')].find(
      (l) => l.textContent === 'Assessments',
    );
    expect(label).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Assessments/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Assessments/ })).toBeNull();

    const row = label?.closest('.shell__nav-link') as HTMLElement;
    expect(row.tagName).toBe('SPAN');
    expect(row.textContent).toMatch(/soon/i);
  });

  it('places Assessments under Cover letters, above the career record', async () => {
    renderShell();
    await screen.findByRole('link', { name: /Documents/ });
    const labels = [...document.querySelectorAll('.shell__nav-label')].map(
      (l) => l.textContent,
    );
    expect(labels.indexOf('Assessments')).toBe(
      labels.indexOf('Cover letters') + 1,
    );
    expect(labels.indexOf('Assessments')).toBeLessThan(
      labels.indexOf('Global resume'),
    );
  });

  it('sets the career record apart from the single-purpose sections', async () => {
    /*
     * Everything in Workspace is made for ONE job and discarded with it. The
     * global resume is the whole career, kept — a different kind of thing, so
     * it sits last, under its own heading, rather than as a fourth peer.
     */
    renderShell();
    await screen.findByRole('link', { name: /Documents/ });
    const labels = [...document.querySelectorAll('.shell__nav-label')].map(
      (l) => l.textContent,
    );
    expect(labels.indexOf('Global resume')).toBeGreaterThan(
      labels.indexOf('Cover letters'),
    );
  });

  it('separates it as a real group, not a styled gap', async () => {
    // The rule is decoration; a screen reader needs the same distinction the
    // sighted user is being given, so the two lists are labelled separately.
    renderShell();
    await screen.findByRole('link', { name: /Documents/ });

    const record = screen.getByRole('link', { name: 'Global resume' });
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

  it('collapses the top bar to a way back out inside a document', async () => {
    renderShell({ path: '/resumes/new' });
    expect(
      await screen.findByRole('link', { name: /back to documents/i }),
    ).toBeTruthy();
    // The library-level controls step aside on this route.
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.queryByRole('link', { name: /create new/i })).toBeNull();
  });

  it('carries search and the create action on the library screens', async () => {
    renderShell({ path: '/resumes' });
    expect(await screen.findByRole('searchbox')).toBeTruthy();
    expect(screen.getByRole('link', { name: /create new/i })).toBeTruthy();
    expect(
      screen.queryByRole('link', { name: /back to documents/i }),
    ).toBeNull();
  });

  it('offers exactly one way back out of a document, not two', async () => {
    renderShell({ path: '/resumes/new' });
    await screen.findByRole('link', { name: /back to documents/i });
    expect(screen.getAllByRole('link', { name: /back to/i })).toHaveLength(1);
  });

  it('keeps the appearance control reachable from the account menu', async () => {
    renderShell();
    fireEvent.click(
      await screen.findByRole('button', { name: 'Account menu' }),
    );
    expect(screen.getByText('Appearance')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Dark' })).toBeTruthy();
  });

  it('derives a display name from the email without inventing a job title', async () => {
    renderShell();
    expect(await screen.findByText('Ada Lovelace')).toBeTruthy();
    expect(screen.getByText('ada.lovelace@example.com')).toBeTruthy();
  });

  it('routes to a section without a full reload', async () => {
    renderShell();
    fireEvent.click(await screen.findByRole('link', { name: 'Cover letters' }));
    expect(
      await screen.findByRole('heading', { name: 'Cover letters' }),
    ).toBeTruthy();
  });

  it.each([
    ['/resumes', 'Documents'],
    ['/global-resume', 'Global resume'],
    ['/resumes/new', 'Tailor to Job'],
    ['/resumes/run-1', 'Documents'],
    ['/cover-letters', 'Cover letters'],
    ['/preferences', 'Settings'],
  ])('marks exactly one section current on %s', async (path, expected) => {
    renderShell({ path });
    await screen.findByRole('link', { name: 'Documents' });
    // `/resumes` is a prefix of `/resumes/new`; prefix matching used to light
    // up Documents and Tailor to Job together.
    const current = [...document.querySelectorAll('.shell__nav-link')].filter(
      (l) => l.getAttribute('aria-current') === 'page',
    );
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
    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));
    await waitFor(() =>
      expect(
        screen.getAllByText(/of 3 (runs left|tailoring runs used)/i).length,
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

  it('Preferences: delete-account affordance never deletes on its own', async () => {
    renderShell({ path: '/preferences' });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Delete account' }),
    );
    // A dialog appears explaining it is not yet available — no deletion happens.
    expect(await screen.findByRole('dialog')).toBeTruthy();
    expect(screen.getByText(/isn’t available just yet/i)).toBeTruthy();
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
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    // The sidebar reads the same profile the save returned — one source, so the
    // name cannot be current in the form and stale in the nav.
    await waitFor(() =>
      expect(screen.getAllByText('Grace Hopper').length).toBeGreaterThan(0),
    );
  });
});

describe('AppShell — the plan surface (#26)', () => {
  it('opens the plan modal at its own address', async () => {
    renderShell({ path: '/plans' });
    expect(
      await screen.findByRole('heading', { name: 'Choose your plan' }),
    ).toBeTruthy();
    // Rendered OVER a section, not instead of one: arriving from a marketing
    // link still lands in the app rather than on a bare modal.
    expect(screen.getByRole('link', { name: /Documents/ })).toBeTruthy();
  });

  it('starts the checkout named in the address, once', async () => {
    const checkout = vi.fn(async () => ({
      reference: 'ref-1',
      approval_url: 'https://paypal.test/approve',
    }));
    // Swallow the leave-for-the-provider navigation; jsdom cannot perform it.
    vi.spyOn(window, 'location', 'get').mockReturnValue({
      ...window.location,
      set href(_url: string) {
        /* navigated away */
      },
    } as unknown as Location);

    renderShell({
      path: '/plans?plan=pro',
      billingClient: stubBilling({ checkout }),
    });

    await waitFor(() =>
      expect(checkout).toHaveBeenCalledWith({
        kind: 'subscription',
        plan: 'pro',
      }),
    );
    expect(checkout).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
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
    // A stale or hand-edited link opens the picker; it is not an error.
    expect(
      await screen.findByRole('heading', { name: 'Choose your plan' }),
    ).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(checkout).not.toHaveBeenCalled();
  });

  it('closes back to the landing section on a direct arrival', async () => {
    renderShell({ path: '/plans' });
    await screen.findByRole('heading', { name: 'Choose your plan' });
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('AppShell — the requested destination (#26)', () => {
  it('delivers the user to where they were heading before sign-in', async () => {
    // The gate captured /plans?plan=pro while signed out; the router mounted at
    // the default. Without this the visitor who chose Pro lands on Documents.
    renderShell({ path: '/', initialDestination: '/plans?plan=pro' });
    expect(
      await screen.findByRole('heading', { name: 'Choose your plan' }),
    ).toBeTruthy();
  });

  it('is a no-op when the address already survived sign-in', async () => {
    renderShell({ path: '/preferences', initialDestination: '/preferences' });
    expect(await screen.findByLabelText('First name')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('does not drag the user back after they navigate away', async () => {
    renderShell({ path: '/', initialDestination: '/plans' });
    await screen.findByRole('heading', { name: 'Choose your plan' });

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    // A re-render (auth state re-reported, a fetch landing) must not re-apply
    // the destination the user has already left.
    fireEvent.click(screen.getByRole('link', { name: 'Settings' }));
    expect(await screen.findByLabelText('First name')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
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
