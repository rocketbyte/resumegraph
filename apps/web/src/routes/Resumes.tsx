import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { RunSummary } from '@cvgs/core';
import { createResumeClient, type ResumeClient } from '../api.js';
import { Badge, Card, Spinner } from '../ui/index.js';

export interface ResumesProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: ResumeClient;
}

const STATUS_TONE = {
  done: 'success',
  failed: 'danger',
  analyzing: 'neutral',
  awaiting_answers: 'warning',
  writing: 'accent',
} as const;

/** The Resumes library: the user's saved tailored resumes + a new-run entry. */
export function Resumes({ client }: ResumesProps) {
  const [runs, setRuns] = useState<RunSummary[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const c = client ?? createResumeClient();
    let alive = true;
    c.listRuns()
      .then((r) => alive && setRuns(r))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [client]);

  return (
    <div className="section">
      <header className="section__head resumes-head">
        <h1>Resumes</h1>
        <Link to="/resumes/new" className="ui-btn ui-btn--primary ui-btn--md">
          Tailor a new resume
        </Link>
      </header>

      {error ? (
        <Card>
          <p className="muted">Couldn’t load your resumes. Please try again.</p>
        </Card>
      ) : runs === null ? (
        <Card>
          <p className="muted">
            <Spinner /> Loading your resumes…
          </p>
        </Card>
      ) : runs.length === 0 ? (
        <Card>
          <h2>No resumes yet</h2>
          <p className="muted">
            Tailor your first resume to a job — we’ll interview you on the gaps
            and produce an ATS-ready result.
          </p>
          <Link
            to="/resumes/new"
            className="ui-btn ui-btn--primary ui-btn--md"
            style={{ marginTop: 'var(--space-3)' }}
          >
            Start your first
          </Link>
        </Card>
      ) : (
        <ul className="resume-list">
          {runs.map((run) => (
            <li key={run.run_id}>
              <Link to={`/resumes/${run.run_id}`} className="resume-row">
                <Card interactive>
                  <div className="resume-row__main">
                    <strong>{run.target_role ?? 'Tailored resume'}</strong>
                    <span className="muted">
                      {new Date(run.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="resume-row__meta">
                    {run.match_score != null && (
                      <Badge tone="accent">Match {run.match_score}%</Badge>
                    )}
                    <Badge tone={STATUS_TONE[run.status]}>{run.status}</Badge>
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
