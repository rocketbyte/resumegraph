import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { RunView } from '@cvgs/core';
import { createResumeClient, type ResumeClient } from '../api.js';
import { Alert, Badge, Card, Spinner } from '../ui/index.js';
import { ResumeView } from '../components/ResumeView.js';

export interface SavedResumeProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: ResumeClient;
}

/** Opens one saved run's review, fetching only that run's detail. */
export function SavedResume({ client }: SavedResumeProps) {
  const { id } = useParams<{ id: string }>();
  const [run, setRun] = useState<RunView | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!id) return;
    const c = client ?? createResumeClient();
    let alive = true;
    c.getRun(id)
      .then((r) => alive && setRun(r))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [id, client]);

  return (
    <div className="section">
      <header className="section__head">
        <Link to="/resumes" className="muted">
          ← Back to resumes
        </Link>
      </header>

      {error ? (
        <Alert tone="danger">Couldn’t load this resume.</Alert>
      ) : run === null ? (
        <Card>
          <p className="muted">
            <Spinner /> Loading…
          </p>
        </Card>
      ) : run.result ? (
        <Card className="review">
          {run.match_score != null && (
            <div className="review__bar">
              <Badge tone="accent">Match {run.match_score}%</Badge>
            </div>
          )}
          <ResumeView resume={run.result} />
        </Card>
      ) : (
        <Card>
          <p className="muted">
            This resume is <strong>{run.status}</strong> — no tailored result yet.
          </p>
        </Card>
      )}
    </div>
  );
}
