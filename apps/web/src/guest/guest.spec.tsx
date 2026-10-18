import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { RunSummary, UsageView, UserProfile } from '@cvgs/core';
import { AppRoot, type GateAuth } from '../app/AppRoot';
import type { AccountClient, BlankRunClient, ResumeClient } from '../api';
import { AccountExistsError } from './session';
import { LaunchPage, type LaunchIntent } from './LaunchPage';
import {
  GuestSignUpDialog,
  type GuestAccountActions,
} from './GuestSignUpDialog';

/* No test reaches Firebase: the guest session is started by a stub. */
vi.mock('./session', async (original) => ({
  ...(await original<typeof import('./session')>()),
  ensureGuestSession: vi.fn(async () => undefined),
}));

const profile: UserProfile = {
  uid: 'u1',
  created_at: '2026-01-01T00:00:00.000Z',
};
const usage: UsageView = {
  plan: 'free',
  limit: 3,
  used: 0,
  remaining: 3,
  period: '2026-10',
  credits: 0,
  subscription: null,
};
const account: AccountClient = {
  getMe: async () => profile,
  updateMe: async ({ weekly_application_goal: goal, ...input }) => ({
    ...profile,
    ...input,
    ...(goal && { weekly_application_goal: goal }),
  }),
  getUsage: async () => usage,
  deleteAccount: async () => ({ status: 'erased' }),
  exportData: async () => ({ blob: new Blob(['{}']), filename: 'data.json' }),
};

function Where() {
  const { pathname, search, state } = useLocation();
  return (
    <output data-testid="where" data-state={JSON.stringify(state)}>
      {pathname + search}
    </output>
  );
}

function launch(
  intent: LaunchIntent,
  at: string,
  over: { runs?: RunSummary[]; fail?: boolean; blankLeft?: boolean } = {},
) {
  const accountClient = {
    getUsage: vi.fn(async () => ({
      ...usage,
      guest: { tailor: true, blank: over.blankLeft ?? true },
    })),
  };
  const blankClient: BlankRunClient = {
    createBlankRun: vi.fn(async () => ({ run_id: 'new-1' })),
    importResume: vi.fn(),
  };
  const resumeClient = {
    listRuns: vi.fn(async () => over.runs ?? []),
  } as unknown as ResumeClient;
  const startSession = vi.fn(async () => {
    if (over.fail) throw new Error('offline');
  });
  const page = (
    <LaunchPage
      intent={intent}
      startSession={startSession}
      accountClient={accountClient}
      blankClient={blankClient}
      resumeClient={resumeClient}
    />
  );
  render(
    <MemoryRouter initialEntries={[at]}>
      <Routes>
        <Route path="/try" element={page} />
        <Route path="/resumes" element={page} />
        <Route path="/try/tailor" element={page} />
        <Route path="/resumes/new" element={<Where />} />
        <Route path="/resumes/:id/editor" element={<Where />} />
      </Routes>
    </MemoryRouter>,
  );
  return { blankClient, startSession };
}

describe('launching from the landing page', () => {
  it('shows the launch screen, then opens a new blank resume in the editor', async () => {
    const { blankClient, startSession } = launch('new', '/try');
    expect(screen.getByRole('status').textContent).toMatch(
      /setting up your resume/i,
    );
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        '/resumes/new-1/editor',
      ),
    );
    expect(startSession).toHaveBeenCalledTimes(1);
    expect(blankClient.createBlankRun).toHaveBeenCalledTimes(1);
  });

  it('carries a chosen template into the editor, adopted', async () => {
    launch('new', '/try?template=executive');
    const where = await screen.findByTestId('where');
    expect(where.textContent).toBe('/resumes/new-1/editor?template=executive');
    expect(where.dataset.state).toBe(JSON.stringify({ adoptTemplate: true }));
  });

  it('ignores a template the editor would refuse', async () => {
    launch('new', '/try?template=nope');
    expect((await screen.findByTestId('where')).textContent).toBe(
      '/resumes/new-1/editor',
    );
  });

  it('reopens a returning guest’s newest resume instead of making another', async () => {
    const { blankClient } = launch('resume', '/resumes', {
      runs: [{ run_id: 'old-9' } as RunSummary],
    });
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe(
        '/resumes/old-9/editor',
      ),
    );
    expect(blankClient.createBlankRun).not.toHaveBeenCalled();
  });

  it('opens the tailoring flow from a “tailor” button', async () => {
    const { blankClient } = launch('tailor', '/try/tailor');
    await waitFor(() =>
      expect(screen.getByTestId('where').textContent).toBe('/resumes/new'),
    );
    expect(blankClient.createBlankRun).not.toHaveBeenCalled();
  });

  it('says kindly when no more blank resumes can be started, with no count', async () => {
    const { blankClient } = launch('new', '/try', { blankLeft: false });
    expect(
      (await screen.findByText(/everything you can without an account/i))
        .textContent,
    ).not.toMatch(/\d/);
    expect(
      screen.getByRole('button', { name: 'Create free account' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Open my resumes' }),
    ).toBeTruthy();
    expect(blankClient.createBlankRun).not.toHaveBeenCalled();
  });

  it('offers to try again when it cannot start', async () => {
    launch('new', '/try', { fail: true });
    expect((await screen.findByRole('alert')).textContent).toMatch(
      /couldn’t set up/i,
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });
});

function stubAuth(guest: boolean): GateAuth & { emit: (v: boolean) => void } {
  let listener: ((v: boolean) => void) | null = null;
  return {
    onAuthChange: (cb) => {
      listener = cb;
      return () => {
        listener = null;
      };
    },
    signOut: vi.fn(async () => undefined),
    isGuest: () => guest,
    emit: (v) => act(() => listener?.(v)),
  };
}

describe('who gets the guest pages', () => {
  it('a signed-out visitor entering at /try', async () => {
    const auth = stubAuth(false);
    render(
      <AppRoot
        auth={auth}
        accountClient={account}
        requestedPath="/try"
        guestMode
      />,
    );
    auth.emit(false);
    expect(await screen.findByText(/setting up your resume/i)).toBeTruthy();
  });

  it('nobody, while guest mode is off', () => {
    const auth = stubAuth(false);
    render(
      <AppRoot auth={auth} accountClient={account} requestedPath="/try" />,
    );
    auth.emit(false);
    expect(
      screen.getByRole('button', { name: /continue with google/i }),
    ).toBeTruthy();
  });

  it('not a signed-out visitor anywhere else', () => {
    const auth = stubAuth(false);
    render(
      <AppRoot
        auth={auth}
        accountClient={account}
        requestedPath="/resumes"
        guestMode
      />,
    );
    auth.emit(false);
    expect(
      screen.getByRole('button', { name: /continue with google/i }),
    ).toBeTruthy();
  });

  it('an account following a landing-page link gets the app’s own start', async () => {
    const auth = stubAuth(false);
    render(
      <AppRoot
        auth={auth}
        accountClient={account}
        requestedPath="/try?template=executive"
        guestMode
      />,
    );
    auth.emit(true);
    expect(
      await screen.findByRole('heading', { name: 'Start a new resume' }),
    ).toBeTruthy();
  });
  it('an account following a landing-page link while guest mode is off still gets the app’s start', async () => {
    const auth = stubAuth(false);
    render(
      <AppRoot auth={auth} accountClient={account} requestedPath="/try" />,
    );
    auth.emit(true);
    expect(
      await screen.findByRole('heading', { name: 'Start a new resume' }),
    ).toBeTruthy();
  });
  it('a returning guest at one of the guest pages', async () => {
    window.history.replaceState(null, '', '/resumes/new');
    const auth = stubAuth(true);
    render(
      <AppRoot
        auth={auth}
        accountClient={account}
        requestedPath="/resumes/new"
        guestMode
      />,
    );
    auth.emit(true);
    expect(
      await screen.findByRole('button', { name: 'Save my resume' }),
    ).toBeTruthy();
    window.history.replaceState(null, '', '/');
  });

  it('never the app: a guest at any other address gets sign-in', () => {
    const auth = stubAuth(true);
    render(
      <AppRoot
        auth={auth}
        accountClient={account}
        requestedPath="/resumes"
        guestMode
      />,
    );
    auth.emit(true);
    expect(
      screen.getByRole('button', { name: /continue with google/i }),
    ).toBeTruthy();
  });
});

function actions(
  overrides: Partial<GuestAccountActions> = {},
): GuestAccountActions {
  return {
    linkWithGoogle: vi.fn(async () => undefined),
    linkWithEmail: vi.fn(async () => undefined),
    guestToken: vi.fn(async () => 'guest-token'),
    signInWithEmail: vi.fn(async () => undefined),
    claim: vi.fn(async () => undefined),
    ...overrides,
  };
}

function fillEmail(email: string, password: string) {
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText(/password/i), {
    target: { value: password },
  });
}

describe('the guest sign-up prompt', () => {
  it('links an email and password to the guest', async () => {
    const a = actions();
    const onAccount = vi.fn();
    render(
      <GuestSignUpDialog
        open
        onClose={vi.fn()}
        onAccount={onAccount}
        actions={a}
      />,
    );
    fillEmail('ada@example.com', 'secret1');
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(onAccount).toHaveBeenCalled());
    expect(a.linkWithEmail).toHaveBeenCalledWith('ada@example.com', 'secret1');
    expect(a.claim).not.toHaveBeenCalled();
  });

  it('signs in to an existing account and claims the work, reading the guest token first', async () => {
    const order: string[] = [];
    const a = actions({
      linkWithEmail: vi.fn(async () => {
        throw new AccountExistsError('password');
      }),
      guestToken: vi.fn(async () => {
        order.push('token');
        return 'guest-token';
      }),
      signInWithEmail: vi.fn(async () => void order.push('sign-in')),
      claim: vi.fn(async () => void order.push('claim')),
    });
    const onAccount = vi.fn();
    render(
      <GuestSignUpDialog
        open
        onClose={vi.fn()}
        onAccount={onAccount}
        actions={a}
      />,
    );
    fillEmail('ada@example.com', 'secret1');
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText(/already exists/i)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'existing' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Sign in and keep my resume' }),
    );

    await waitFor(() => expect(onAccount).toHaveBeenCalled());
    expect(order).toEqual(['token', 'sign-in', 'claim']);
    expect(a.claim).toHaveBeenCalledWith('guest-token');
  });

  it('says so when the work could not be moved, and can try again', async () => {
    let fail = true;
    const a = actions({
      linkWithEmail: vi.fn(async () => {
        throw new AccountExistsError('password');
      }),
      claim: vi.fn(async () => {
        if (fail) throw new Error('500');
      }),
    });
    const onAccount = vi.fn();
    render(
      <GuestSignUpDialog
        open
        onClose={vi.fn()}
        onAccount={onAccount}
        actions={a}
      />,
    );
    fillEmail('ada@example.com', 'secret1');
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByText(/already exists/i);
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'existing' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Sign in and keep my resume' }),
    );
    expect((await screen.findByRole('alert')).textContent).toMatch(
      /couldn’t move your resume/i,
    );

    fail = false;
    fireEvent.click(
      screen.getByRole('button', { name: 'Sign in and keep my resume' }),
    );
    await waitFor(() => expect(onAccount).toHaveBeenCalled());
    // The guest token was read once and kept, so the retry did not need the guest.
    expect(a.guestToken).toHaveBeenCalledTimes(1);
  });
});
