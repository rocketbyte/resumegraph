import { useMemo } from 'react';
import { createTailorClient, type TailorClient } from '../api.js';
import { useRun } from '../hooks/useRun.js';
import { IntakePanel } from '../components/IntakePanel.js';
import { InterviewPanel } from '../components/InterviewPanel.js';
import { ResumeView } from '../components/ResumeView.js';

export interface AppProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: TailorClient;
}

/** The MVP screen: intake (left) → one-question interview → streamed review (right). */
export function App({ client }: AppProps) {
  const tailorClient = useMemo(() => client ?? createTailorClient(), [client]);
  const run = useRun(tailorClient);

  return (
    <main className="tailor">
      <header className="app-header">
        <h1>cv-graph-stack</h1>
        <p>Tailor your resume to a job — grounded in your real experience.</p>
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
            <p className="signed-out" role="alert">
              Please sign in to continue.
            </p>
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
