import { useEffect, useMemo, useState } from 'react';
import { createTailorClient, type TailorClient } from '../api.js';
import { onAuthChange, signIn, signOut } from '../auth.js';
import { useRun } from '../hooks/useRun.js';
import { IntakePanel } from '../components/IntakePanel.js';
import { InterviewDialog } from '../features/tailor/InterviewDialog.js';
import { ResumeView } from '../components/ResumeView.js';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { Card } from '@/components/Card';
import { ThemeToggle } from '@/components/ThemeToggle';

/**
 * Auth actions the screen needs, injectable so tests drive them without touching
 * Firebase (mirrors the injected `client`). Defaults to the real helpers.
 */
export interface AuthControls {
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  onAuthChange: (cb: (signedIn: boolean) => void) => () => void;
}

const realAuth: AuthControls = {
  // The helper also reports whether the account is new; this screen does not need it.
  signIn: async () => {
    await signIn();
  },
  signOut,
  onAuthChange,
};

export interface AppProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: TailorClient;
  /** Injectable for tests; defaults to the real Firebase auth helpers. */
  auth?: AuthControls;
  /** When true, omit the standalone header (the app shell provides chrome). */
  chromeless?: boolean;
}

/** The MVP screen: intake (left) → one-question interview → streamed review (right). */
export function App({ client, auth = realAuth, chromeless = false }: AppProps) {
  const tailorClient = useMemo(() => client ?? createTailorClient(), [client]);
  const run = useRun(tailorClient);

  // `null` until the first auth event, so the header shows neither control while
  // Firebase resolves the persisted session.
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => auth.onAuthChange(setSignedIn), [auth]);

  return (
    <main className="mx-auto max-w-(--container-max) p-(--space-5)">
      {!chromeless && (
        <header className="mb-(--space-5) flex items-start justify-between gap-(--space-4)">
          <div className="app-title">
            <h1 className="text-(length:--text-2xl) font-bold tracking-[-0.01em]">
              cv-graph-stack
            </h1>
            <p className="mt-(--space-1) text-(length:--text-sm) text-(--color-text-muted)">
              Tailor your resume to a job — grounded in your real experience.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-(--space-3)">
            <ThemeToggle />
            {signedIn === false && (
              <Button variant="outline" onClick={() => void auth.signIn()}>
                Sign in with Google
              </Button>
            )}
            {signedIn === true && (
              <Button variant="ghost" onClick={() => void auth.signOut()}>
                Sign out
              </Button>
            )}
          </div>
        </header>
      )}

      <div className="grid grid-cols-[minmax(320px,420px)_1fr] items-start gap-(--space-5) max-[820px]:grid-cols-1">
        <Card className="left">
          <IntakePanel
            disabled={run.phase !== 'intake' && run.phase !== 'error'}
            onContinue={(resume, jobText) => void run.start(resume, jobText)}
          />
        </Card>

        <Card className="right">
          {run.signedOut && (
            <div className="flex flex-col gap-(--space-4)" role="alert">
              <Alert variant="warning">Please sign in to continue.</Alert>
              <Button onClick={() => void auth.signIn()}>
                Sign in with Google
              </Button>
            </div>
          )}

          {run.phase === 'intake' && !run.signedOut && (
            <p className="text-(--color-text-muted)">
              Add your resume and the job, then Continue.
            </p>
          )}

          {run.phase === 'analyzing' && (
            <p className="text-(--color-text-muted)">
              <Spinner /> Analyzing the posting and your resume…
            </p>
          )}

          <InterviewDialog
            run={run}
            open={run.phase === 'interview'}
            onClose={() => undefined}
          />

          {run.phase === 'writing' && (
            <div className="flex flex-col gap-(--space-4)" aria-live="polite">
              <p className="text-(--color-text-muted)">
                <Spinner /> Writing your tailored resume…
              </p>
              <pre className="font-(family-name:--font-mono) text-(length:--text-sm) whitespace-pre-wrap text-(--color-text-muted)">
                {run.progress}
              </pre>
            </div>
          )}

          {run.phase === 'review' && run.result && (
            <ResumeView resume={run.result} />
          )}

          {run.phase === 'error' && !run.signedOut && (
            <Alert variant="destructive">
              Something went wrong: {run.error}
            </Alert>
          )}
        </Card>
      </div>
    </main>
  );
}

export default App;
