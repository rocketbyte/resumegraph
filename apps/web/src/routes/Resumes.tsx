import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { RunSummary } from '@cvgs/core';
import { createResumeClient, type ResumeClient } from '../api.js';
import { DocumentCard } from '../components/DocumentCard.js';
import {
  Card,
  EmptyState,
  Icon,
  SegmentedControl,
  Spinner,
  type SegmentOption,
} from '../ui/index.js';

export interface ResumesProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: ResumeClient;
}

type Filter = 'all' | 'ready' | 'in-progress';

const FILTERS: readonly SegmentOption<Filter>[] = [
  { value: 'all', label: 'All' },
  { value: 'ready', label: 'Ready' },
  { value: 'in-progress', label: 'In progress' },
];

/** The Resumes library: the user's saved tailored resumes + a new-run entry. */
export function Resumes({ client }: ResumesProps) {
  const [runs, setRuns] = useState<RunSummary[] | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [params] = useSearchParams();
  const query = params.get('q')?.trim().toLowerCase() ?? '';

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

  // Filtering is client-side over the already-loaded summaries: the list is
  // owner-scoped and summary-only, and there is no server search endpoint.
  const visible = useMemo(() => {
    if (!runs) return null;
    return runs.filter((run) => {
      if (filter === 'ready' && run.status !== 'done') return false;
      if (filter === 'in-progress' && run.status === 'done') return false;
      if (!query) return true;
      return (run.target_role ?? '').toLowerCase().includes(query);
    });
  }, [runs, filter, query]);

  return (
    <div className="section">
      <header className="section__head resumes-head">
        <div>
          <h1>My documents</h1>
          <p className="muted">
            {query
              ? `Resumes matching “${params.get('q')}”.`
              : 'Each one is written for a single job, from what you have actually done.'}
          </p>
        </div>
        {/* "Create new" lives in the top bar on library screens — not repeated here. */}
        <div className="resumes-head__tools">
          <SegmentedControl<Filter>
            options={FILTERS}
            value={filter}
            onChange={setFilter}
            aria-label="Filter resumes"
          />
        </div>
      </header>

      {error ? (
        <Card>
          <p className="muted">Couldn’t load your resumes. Please try again.</p>
        </Card>
      ) : visible === null ? (
        <Card>
          <p className="muted">
            <Spinner /> Loading your resumes…
          </p>
        </Card>
      ) : visible.length === 0 ? (
        runs?.length ? (
          <EmptyState icon="search" title="Nothing matches">
            Try a different filter or search term.
          </EmptyState>
        ) : (
          /*
           * The first thing a new account sees here. It says what a document IS
           * and what starting one costs them — in two sentences, because someone
           * looking at an empty screen is deciding whether to bother, not
           * studying how the pipeline works.
           */
          <EmptyState
            icon="description"
            title="Let’s make your first resume"
            action={
              <Link
                to="/resumes/new"
                className="ui-btn ui-btn--primary ui-btn--md"
              >
                Tailor my first resume
                <Icon name="arrow_forward" size={18} />
              </Link>
            }
            footnote={
              <>
                It also starts your{' '}
                <Link to="/global-resume">global resume</Link> — your career, in
                one place.
              </>
            }
          >
            Paste a job posting and we’ll ask about the parts your experience
            doesn’t already prove. You get a resume written for that job, from
            what you have really done.
          </EmptyState>
        )
      ) : (
        <ul className="resume-list">
          {visible.map((run) => (
            <li key={run.run_id}>
              <DocumentCard run={run} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
