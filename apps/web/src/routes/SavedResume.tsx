import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { RunView } from '@cvgs/core';
import { createResumeClient, type ResumeClient } from '../api.js';
import {
  Alert,
  Card,
  GlassPanel,
  Icon,
  ScoreRing,
  Spinner,
} from '../ui/index.js';
import { ResumeView } from '../components/ResumeView.js';

export interface SavedResumeProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: ResumeClient;
}

/**
 * Opens one saved run's review, fetching only that run's detail. Uses the same
 * split document + insights layout as the live review step, so a resume looks
 * the same whether you just made it or came back to it.
 */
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
      {/* The way back out lives in the top bar on this route — not repeated here. */}
      <header className="section__head">
        <h1>Tailored resume</h1>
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
        <div className="tailor-ws__split tailor-ws__split--review">
          <section className="review-doc" aria-label="Resume preview">
            <div className="review-doc__page">
              <ResumeView resume={run.result} showAudit={false} />
            </div>
          </section>

          <aside className="interview-aside" aria-label="Insights">
            {run.match_score != null && (
              <GlassPanel className="aside-card aside-card--score">
                <ScoreRing value={run.match_score} label="Job match score" />
                <div>
                  <p className="aside-card__role">Job match score</p>
                  <p className="aside-card__note">
                    Measured against the posting before tailoring.
                  </p>
                </div>
              </GlassPanel>
            )}

            {run.result.changes.length > 0 && (
              <GlassPanel className="aside-card">
                <h3 className="aside-card__title">
                  <Icon name="auto_fix" size={16} />
                  Key improvements
                </h3>
                <ul className="aside-tips">
                  {run.result.changes.map((change, i) => (
                    <li key={i}>
                      <Icon name="check" size={16} />
                      <span>{change}</span>
                    </li>
                  ))}
                </ul>
              </GlassPanel>
            )}

            {run.result.still_missing.length > 0 && (
              <GlassPanel className="aside-card aside-card--warn">
                <h3 className="aside-card__title">
                  <Icon name="lightbulb" size={16} />
                  Still not evidenced
                </h3>
                <ul className="aside-tips">
                  {run.result.still_missing.map((item, i) => (
                    <li key={i}>
                      <Icon name="more" size={16} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </GlassPanel>
            )}
          </aside>
        </div>
      ) : (
        <Card>
          <p className="muted">
            This resume is <strong>{run.status}</strong> — no tailored result
            yet.
          </p>
        </Card>
      )}
    </div>
  );
}
