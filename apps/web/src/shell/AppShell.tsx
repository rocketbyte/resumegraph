import { useCallback, useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { UnauthorizedError, type UsageView, type UserProfile } from '@cvgs/core';
import { createAccountClient, type AccountClient } from '../api.js';
import { TopBar } from './TopBar.js';
import { Sidebar } from './Sidebar.js';
import { Dashboard } from '../routes/Dashboard.js';
import { Resumes } from '../routes/Resumes.js';
import { SavedResume } from '../routes/SavedResume.js';
import { TailorWorkspace } from '../features/tailor/TailorWorkspace.js';
import { Preferences } from '../routes/Preferences.js';
import { CoverLetters } from '../routes/CoverLetters.js';
import './shell.css';

export interface AppShellProps {
  /** Injectable for tests; defaults to the real fetch-backed account client. */
  accountClient?: AccountClient;
  /** Called when an owner-scoped request returns 401 (session expired). */
  onUnauthorized?: () => void;
  /** Injectable sign-out for the account menu / preferences (defaults to real). */
  signOut?: () => Promise<void>;
}

/** Authenticated layout: top bar + sidebar + routed section outlet. */
export function AppShell({ accountClient, onUnauthorized, signOut }: AppShellProps) {
  const client = useMemo(
    () => accountClient ?? createAccountClient(),
    [accountClient],
  );
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [usage, setUsage] = useState<UsageView | null>(null);
  const [usageError, setUsageError] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const on401 = useCallback(
    (err: unknown) => {
      if (err instanceof UnauthorizedError) onUnauthorized?.();
      return err instanceof UnauthorizedError;
    },
    [onUnauthorized],
  );

  const loadUsage = useCallback(async () => {
    setUsageError(false);
    try {
      setUsage(await client.getUsage());
    } catch (err) {
      if (!on401(err)) setUsageError(true);
    }
  }, [client, on401]);

  useEffect(() => {
    let alive = true;
    client
      .getMe()
      .then((p) => alive && setProfile(p))
      .catch(on401);
    void loadUsage();
    return () => {
      alive = false;
    };
  }, [client, loadUsage, on401]);

  return (
    <div className="shell">
      <TopBar
        email={profile?.email}
        signOut={signOut}
        onToggleNav={() => setDrawerOpen((o) => !o)}
      />
      <div className="shell__body">
        <Sidebar
          usage={usage}
          open={drawerOpen}
          onNavigate={() => setDrawerOpen(false)}
        />
        <main className="shell__main">
          <Routes>
            <Route
              path="/"
              element={
                <Dashboard
                  usage={usage}
                  usageError={usageError}
                  onRetryUsage={loadUsage}
                />
              }
            />
            <Route path="/resumes" element={<Resumes />} />
            <Route path="/resumes/new" element={<TailorWorkspace />} />
            <Route path="/resumes/:id" element={<SavedResume />} />
            <Route path="/cover-letters" element={<CoverLetters />} />
            <Route
              path="/preferences"
              element={
                <Preferences profile={profile} usage={usage} signOut={signOut} />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
