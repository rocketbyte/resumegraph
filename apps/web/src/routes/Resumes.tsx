import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { CoverLetterSummary, RunSummary } from '@cvgs/core';
import {
  createCoverLetterClient,
  createResumeClient,
  type BlankRunClient,
  type CoverLetterClient,
  type ResumeClient,
} from '../api.js';
import { DocumentCard } from '../components/DocumentCard.js';
import { NewDocumentCard } from '../components/NewDocumentCard.js';
import {
  Card,
  EmptyState,
  Icon,
  LoadingState,
  SegmentedControl,
  type SegmentOption,
} from '../ui/index.js';

export interface ResumesProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: ResumeClient;
  /** Likewise. Read only to say which jobs already have a letter written. */
  coverClient?: CoverLetterClient;
  /** Likewise. Mints the empty document the blank tile opens. */
  blankClient?: BlankRunClient;
}

type Filter = 'all' | 'ready' | 'in-progress';

const FILTERS: readonly SegmentOption<Filter>[] = [
  { value: 'all', label: 'All' },
  { value: 'ready', label: 'Ready' },
  { value: 'in-progress', label: 'In progress' },
];

/** The Resumes library: the user's saved tailored resumes + a new-run entry. */
export function Resumes({ client, coverClient, blankClient }: ResumesProps) {
  /* Resolved once and held, because the CARDS need it too — the menu's delete
     goes through the same client this screen lists with, so a test that stubs
     the listing stubs the deletion with it. */
  const [resumes] = useState(() => client ?? createResumeClient());
  const [runs, setRuns] = useState<RunSummary[] | null>(null);
  const [letters, setLetters] = useState<CoverLetterSummary[]>([]);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [params] = useSearchParams();
  const query = params.get('q')?.trim().toLowerCase() ?? '';

  useEffect(() => {
    const c = resumes;
    let alive = true;
    c.listRuns()
      .then((r) => alive && setRuns(r))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [resumes]);

  /*
   * Which jobs already have a cover letter, in ONE request for the whole list.
   *
   * A card offering "write" or "view" needs to know, and asking per card would
   * be one request per résumé for a fact a single listing answers. Its own
   * effect rather than a chained `then`, so a slow or failing letters listing
   * cannot hold up or break the documents this screen is actually for.
   *
   * A failure is not surfaced: with no letters known, every finished résumé is
   * offered "write", which is what a candidate with no letters would see anyway
   * and one press away from the truth either way.
   */
  useEffect(() => {
    const c = coverClient ?? createCoverLetterClient();
    let alive = true;
    c.listCoverLetters()
      .then((l) => alive && setLetters(l))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [coverClient]);

  /*
   * The letter for a job, by the run it was written from. The FIRST of any
   * duplicates: the listing is newest-first, so a job written for twice shows
   * its most recent letter.
   */
  const lettersByRun = useMemo(() => {
    const map = new Map<string, CoverLetterSummary>();
    for (const letter of letters) {
      if (!map.has(letter.run_id)) map.set(letter.run_id, letter);
    }
    return map;
  }, [letters]);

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

  /*
   * Drop a deleted document from the list without re-fetching it.
   *
   * The server has already removed it, so a re-list would return the same
   * answer one round trip later — and the count in the sidebar reads from this
   * same state. Its letters go with it, which is what the server did too: the
   * card for a run that is gone must not keep offering to open a letter written
   * from it.
   */
  const forget = useCallback((runId: string) => {
    setRuns((current) => current?.filter((r) => r.run_id !== runId) ?? null);
    setLetters((current) => current.filter((l) => l.run_id !== runId));
  }, []);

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
        {/* Tailoring is reached from the sidebar's own row, so this screen
            does not repeat it as a second control for one destination. */}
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
        <LoadingState label="Loading your resumes" />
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
          {/*
           * First in the grid, and only once there is a library to be first in
           * — the empty state already invites this at length, and two
           * invitations on one empty screen is the second apologising for the
           * first. Last would move as the library grows; first is the same
           * place forever.
           */}
          <li>
            <NewDocumentCard client={blankClient} />
          </li>
          {visible.map((run) => (
            <li key={run.run_id}>
              <DocumentCard
                run={run}
                coverLetter={lettersByRun.get(run.run_id)}
                onDeleted={forget}
                client={resumes}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
