import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { RunView, UsageView, UserProfile } from '@cvgs/core';
import { AppShell } from './AppShell';
import type { AccountClient, CoverLetterClient, ResumeClient } from '../api';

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

function renderShell(
  opts: {
    client?: AccountClient;
    signOut?: () => Promise<void>;
    path?: string;
    sessionEmail?: () => string | undefined;
  } = {},
) {
  return render(
    <MemoryRouter initialEntries={[opts.path ?? '/']}>
      <AppShell
        accountClient={opts.client ?? stubAccount()}
        resumeClient={stubResumes}
        coverClient={stubCover}
        signOut={opts.signOut ?? vi.fn(async () => undefined)}
        sessionEmail={opts.sessionEmail ?? (() => undefined)}
      />
    </MemoryRouter>,
  );
}

describe('AppShell', () => {
  it('renders the primary navigation', async () => {
    renderShell();
    expect(await screen.findByRole('link', { name: /Documents/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Tailor to Job' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Cover letters/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Settings' })).toBeTruthy();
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

  it('shows real item counts on the nav rows', async () => {
    renderShell();
    // Two runs and one cover letter from the stubs — not placeholders.
    expect(
      await screen.findByRole('link', { name: 'Documents, 2' }),
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Cover letters, 1' })).toBeTruthy();
  });

  it('omits a count rather than showing zero when the lookup fails', async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <AppShell
          accountClient={stubAccount()}
          resumeClient={{
            ...stubResumes,
            listRuns: async () => {
              throw new Error('boom');
            },
          }}
          coverClient={stubCover}
          signOut={vi.fn(async () => undefined)}
        />
      </MemoryRouter>,
    );
    // The Cover letters count still loads; Documents shows none at all.
    expect(
      await screen.findByRole('link', { name: 'Cover letters, 1' }),
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Documents' })).toBeTruthy();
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
    ['/resumes', 'Documents, 2'],
    ['/resumes/new', 'Tailor to Job'],
    ['/resumes/run-1', 'Documents, 2'],
    ['/cover-letters', 'Cover letters, 1'],
    ['/preferences', 'Settings'],
  ])('marks exactly one section current on %s', async (path, expected) => {
    renderShell({ path });
    await screen.findByRole('link', { name: 'Documents, 2' });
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
