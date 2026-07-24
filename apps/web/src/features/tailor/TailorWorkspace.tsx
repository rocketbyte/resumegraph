import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { createTailorClient, type TailorClient } from '../../api.js';
import { useRun, type Phase } from '../../hooks/useRun.js';
import { IntakePanel } from '../../components/IntakePanel.js';
import { InterviewPanel } from '../../components/InterviewPanel.js';
import { ResumeView } from '../../components/ResumeView.js';
import { Alert, Badge, Button, Card, Spinner, cx } from '../../ui/index.js';
import { resumeToText } from './resumeText.js';
import './tailor.css';

const STEPS = ['Upload', 'Interview', 'Review'] as const;
type Step = (typeof STEPS)[number];

/** Map the run phase to a workspace step for the stepper indicator. */
function stepForPhase(phase: Phase): Step {
  if (phase === 'intake' || phase === 'analyzing') return 'Upload';
  if (phase === 'interview') return 'Interview';
  return 'Review'; // writing | review | error
}

export interface TailorWorkspaceProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: TailorClient;
}

/** The staged tailoring workspace: Upload → Interview → Review, in the shell. */
export function TailorWorkspace({ client }: TailorWorkspaceProps) {
  const tailorClient = useMemo(() => client ?? createTailorClient(), [client]);
  const run = useRun(tailorClient);
  const current = stepForPhase(run.phase);

  return (
    <div className="section">
      <header className="section__head tailor-head">
        <div>
          <h1>Tailor a resume</h1>
          <Link to="/resumes" className="muted tailor-back">
            ← Back to resumes
          </Link>
        </div>
      </header>

      <ol className="stepper" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li
            key={s}
            className={cx('stepper__step', s === current && 'stepper__step--active')}
            aria-current={s === current ? 'step' : undefined}
          >
            <span className="stepper__index">{i + 1}</span>
            {s}
          </li>
        ))}
      </ol>

      {current === 'Upload' && (
        <Card>
          {run.phase === 'analyzing' ? (
            <p className="muted">
              <Spinner /> Analyzing the posting and your resume…
            </p>
          ) : (
            <IntakePanel
              onContinue={(resume, jobText) => void run.start(resume, jobText)}
            />
          )}
        </Card>
      )}

      {current === 'Interview' && run.currentQuestion && (
        <Card>
          <InterviewPanel
            question={run.currentQuestion}
            index={run.cursor}
            total={run.questions.length}
            onAnswer={run.answer}
          />
        </Card>
      )}

      {current === 'Review' && (
        <>
          {run.phase === 'writing' && (
            <Card>
              <div className="stack" aria-live="polite">
                <p className="muted">
                  <Spinner /> Writing your tailored resume…
                </p>
                <pre className="progress">{run.progress}</pre>
              </div>
            </Card>
          )}

          {run.phase === 'review' && run.result && (
            <ReviewStep matchScore={run.matchScore} result={run.result} />
          )}

          {run.phase === 'error' && (
            <Alert tone="danger">Something went wrong: {run.error}</Alert>
          )}
        </>
      )}
    </div>
  );
}

interface ReviewStepProps {
  matchScore: number | null;
  result: import('@cvgs/core').TailoredResume;
}

function ReviewStep({ matchScore, result }: ReviewStepProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard?.writeText(resumeToText(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable — ignore */
    }
  }

  return (
    <Card className="review">
      <div className="review__bar">
        {matchScore != null && (
          <Badge tone="accent">Match {matchScore}%</Badge>
        )}
        <Button variant="secondary" size="sm" onClick={() => void copy()}>
          {copied ? 'Copied!' : 'Copy as text'}
        </Button>
      </div>
      <ResumeView resume={result} />
    </Card>
  );
}
