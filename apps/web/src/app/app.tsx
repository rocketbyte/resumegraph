import { useEffect, useMemo, useState } from 'react';
import { createTailorClient, type TailorClient } from '../api.js';
import { onAuthChange, signIn, signOut } from '../auth.js';
import { useRun } from '../hooks/useRun.js';
import { IntakePanel } from '../components/IntakePanel.js';
import { InterviewPanel } from '../components/InterviewPanel.js';
import { ResumeView } from '../components/ResumeView.js';

/**
 * Auth actions the screen needs, injectable so tests drive them without touching
 * Firebase (mirrors the injected `client`). Defaults to the real helpers.
 */
export interface AuthControls {
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  onAuthChange: (cb: (signedIn: boolean) => void) => () => void;
}

const realAuth: AuthControls = { signIn, signOut, onAuthChange };

export interface AppProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: TailorClient;
  /** Injectable for tests; defaults to the real Firebase auth helpers. */
  auth?: AuthControls;
}

/** The MVP screen: intake (left) → one-question interview → streamed review (right). */
export function App({ client, auth = realAuth }: AppProps) {
  const tailorClient = useMemo(() => client ?? createTailorClient(), [client]);
  const run = useRun(tailorClient);

  // `null` until the first auth event, so the header shows neither control while
  // Firebase resolves the persisted session.
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => auth.onAuthChange(setSignedIn), [auth]);

  return (
    <main className="tailor">
      <header className="app-header">
        <div className="app-title">
          <h1>cv-graph-stack</h1>
          <p>Tailor your resume to a job — grounded in your real experience.</p>
        </div>
        <div className="auth-control">
          {signedIn === false && (
            <button type="button" onClick={() => void auth.signIn()}>
              Sign in with Google
            </button>
          )}
          {signedIn === true && (
            <button type="button" onClick={() => void auth.signOut()}>
              Sign out
            </button>
          )}
        </div>
      </header>

      <div className="layout">
        <div className="left">
          <IntakePanel
            disabled={run.phase !== 'intake' && run.phase !== 'error'}
            onContinue={(resume, jobText) => void run.start(resume, jobText)}
          />
        </div>

        <div className="right">
          {run.signedOut && (
            <div className="signed-out" role="alert">
              <p>Please sign in to continue.</p>
              <button type="button" onClick={() => void auth.signIn()}>
                Sign in with Google
              </button>
            </div>
          )}

          {run.phase === 'intake' && !run.signedOut && (
            <p className="hint">Add your resume and the job, then Continue.</p>
          )}

          {run.phase === 'analyzing' && (
            <p className="status">Analyzing the posting and your resume…</p>
          )}

          {run.phase === 'interview' && run.currentQuestion && (
            <InterviewPanel
              question={run.currentQuestion}
              index={run.cursor}
              total={run.questions.length}
              onAnswer={run.answer}
            />
          )}

          {run.phase === 'writing' && (
            <div className="status" aria-live="polite">
              <p>Writing your tailored resume…</p>
              <pre className="progress">{run.progress}</pre>
            </div>
          )}

          {run.phase === 'review' && run.result && (
            <ResumeView resume={run.result} />
          )}

          {run.phase === 'error' && !run.signedOut && (
            <p className="error" role="alert">
              Something went wrong: {run.error}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}

export default App;
