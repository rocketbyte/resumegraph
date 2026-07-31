import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { RunView } from '@cvgs/core';
import { createResumeClient, type ResumeClient } from '../api.js';
import { Alert, Card, GlassPanel, Icon, Spinner } from '../ui/index.js';
import { TemplateDocument } from '../features/template/TemplateDocument.js';
import { MatchScoreCard } from '../components/MatchScoreCard.js';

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
        {/* A finished resume can be corrected and re-templated without
            re-running the tailoring (#29). An unfinished one has nothing to
            design, so the entry is absent rather than disabled. */}
        {run?.result && (
          <Link
            to={`/resumes/${id}/design`}
            className="ui-btn ui-btn--secondary ui-btn--md"
          >
            <Icon name="auto_fix" size={16} />
            Design
          </Link>
        )}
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
          {/* Rendered in the template stored for it, or the catalog default —
              not in an unnamed generic layout (#29). */}
          <section className="review-doc" aria-label="Resume preview">
            <TemplateDocument
              resume={run.result.resume_object}
              presentation={run.presentation}
            />
          </section>

          <aside className="interview-aside" aria-label="Insights">
            {/* The tailored resume's match, falling back to the original's
                for a run saved before #27. Same card the live review uses. */}
            <MatchScoreCard
              before={run.match_score ?? null}
              after={run.match_score_after ?? null}
            />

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
