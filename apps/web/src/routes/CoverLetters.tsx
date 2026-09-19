import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type {
  CoverLetterSummary,
  CoverLetterView,
  RunSummary,
} from '@cvgs/core';
import {
  createCoverLetterClient,
  createResumeClient,
  type CoverLetterClient,
  type ResumeClient,
} from '../api.js';
import { Button, EmptyState, Icon, LoadingState } from '../ui/index.js';
import {
  useAvailability,
  useRefreshUsage,
} from '../features/billing/BillingProvider.js';
import {
  CoverLetterCard,
  CoverLetterRow,
} from '../features/cover/CoverLetterItem.js';
import { CoverLetterComposer } from '../features/cover/CoverLetterComposer.js';
import { LetterDialog } from '../features/cover/LetterDialog.js';
import { NewLetterEntry } from '../features/cover/NewLetterEntry.js';
import {
  LibraryViewsMenu,
  type LibraryView,
} from '../components/LibraryViewsMenu.js';
import {
  LayoutToggle,
  useLibraryLayout,
} from '../features/library/LayoutToggle.js';
import { LibraryGroups } from '../features/library/LibraryGroups.js';
import { titleOf } from '../documentTitle.js';
import '../features/cover/cover.css';

export interface CoverLettersProps {
  /** Injectable for tests; default to the real fetch-backed clients. */
  coverClient?: CoverLetterClient;
  resumeClient?: ResumeClient;
}

/** Cover letters: the library of letters, and the composer that writes one. */
export function CoverLetters({ coverClient, resumeClient }: CoverLettersProps) {
  const [cover] = useState(() => coverClient ?? createCoverLetterClient());
  const [resumes] = useState(() => resumeClient ?? createResumeClient());

  /*
   * The screen can be ARRIVED AT about one resume or one letter.
   *
   * `?run=` opens the composer with that resume chosen — a library card asks
   * for a letter for the job it is for, which is the only moment a candidate
   * has that job in mind. `?letter=` opens a letter already written. Neither
   * GENERATES: writing is a billable call, and a link that spends an allowance
   * on arrival is one a candidate can follow by accident.
   */
  const [params, setParams] = useSearchParams();
  const wantedRun = params.get('run');
  const wantedLetter = params.get('letter');
  const view: LibraryView =
    params.get('view') === 'archived' ? 'archived' : 'active';

  const setParam = useCallback(
    (key: string, value: string | null) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value === null) next.delete(key);
          else next.set(key, value);
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );
  const setView = useCallback(
    (value: LibraryView) => setParam('view', value === 'active' ? null : value),
    [setParam],
  );

  const [runs, setRuns] = useState<RunSummary[] | null>(null);
  const [letters, setLetters] = useState<CoverLetterSummary[] | null>(null);
  const [composing, setComposing] = useState(Boolean(wantedRun));

  useEffect(() => {
    let alive = true;
    void resumes
      .listRuns()
      .then((r) => alive && setRuns(r))
      .catch(() => alive && setRuns([]));
    void cover
      .listCoverLetters()
      .then((l) => alive && setLetters(l))
      .catch(() => alive && setLetters([]));
    return () => {
      alive = false;
    };
  }, [cover, resumes]);

  /* What a letter can be written from: a finished resume tailored to a job. */
  const tailored = useMemo(
    () =>
      (runs ?? []).filter(
        (r) => r.status === 'done' && r.origin !== 'scratch' && !r.archived_at,
      ),
    [runs],
  );
  const resumeTitles = useMemo(
    () => new Map((runs ?? []).map((r) => [r.run_id, titleOf(r)])),
    [runs],
  );

  const available = useAvailability('run');
  const refreshUsage = useRefreshUsage();

  const written = useCallback(
    (letter: CoverLetterView) => {
      const { letter: _body, ...summary } = letter;
      setLetters((current) => [summary, ...(current ?? [])]);
      refreshUsage();
    },
    [refreshUsage],
  );

  const closeComposer = useCallback(() => {
    setComposing(false);
    if (wantedRun) setParam('run', null);
  }, [wantedRun, setParam]);

  const [layout, chooseLayout] = useLibraryLayout(
    'cvgs.letters.layout',
    letters?.length ?? 0,
  );
  const shown = useMemo(
    () =>
      letters?.filter(
        (l) => Boolean(l.archived_at) === (view === 'archived'),
      ) ?? null,
    [letters, view],
  );
  const refile = useCallback((id: string, archivedAt: string | null) => {
    setLetters(
      (current) =>
        current?.map((l) =>
          l.id === id ? { ...l, archived_at: archivedAt ?? undefined } : l,
        ) ?? null,
    );
  }, []);
  const forget = useCallback((id: string) => {
    setLetters((current) => current?.filter((l) => l.id !== id) ?? null);
  }, []);

  const itemProps = (letter: CoverLetterSummary) => ({
    letter,
    resumeTitle: letter.run_id ? resumeTitles.get(letter.run_id) : undefined,
    client: cover,
    onOpen: (id: string) => setParam('letter', id),
    onArchived: refile,
    onDeleted: forget,
  });

  return (
    <div className="section">
      <header className="section__head resumes-head">
        <div>
          <h1>
            {view === 'archived' ? 'Archived cover letters' : 'Cover letters'}
          </h1>
          <p className="muted">
            {view === 'archived' ? (
              <>
                Put away, not deleted — restore any of them from its menu.{' '}
                <button
                  type="button"
                  className="resumes-head__back"
                  onClick={() => setView('active')}
                >
                  Back to my cover letters
                </button>
              </>
            ) : (
              'Grounded in your own experience — never invented.'
            )}
          </p>
        </div>
        <div className="resumes-head__tools">
          <LayoutToggle layout={layout} onChange={chooseLayout} />
          <LibraryViewsMenu view={view} onView={setView} />
        </div>
      </header>

      {shown === null ? (
        <LoadingState label="Loading your cover letters" />
      ) : shown.length === 0 ? (
        view === 'archived' ? (
          <EmptyState icon="archive" title="Nothing archived">
            Archive a cover letter from its menu to put it away without deleting
            it.
          </EmptyState>
        ) : (
          <EmptyState
            icon="mail"
            title="No cover letters yet"
            action={
              <Button onClick={() => setComposing(true)}>
                Write a cover letter
                <Icon name="arrow_forward" size={18} />
              </Button>
            }
          >
            Write one from a resume you tailored, or from a job posting — it
            uses what you already told us, so there is nothing to fill in again.
          </EmptyState>
        )
      ) : (
        <LibraryGroups
          items={shown}
          layout={layout}
          keyOf={(letter) => letter.id}
          lead={
            view === 'active' ? (
              <NewLetterEntry
                variant={layout === 'grid' ? 'card' : 'row'}
                onStart={() => setComposing(true)}
              />
            ) : undefined
          }
          renderCard={(letter) => <CoverLetterCard {...itemProps(letter)} />}
          renderRow={(letter) => <CoverLetterRow {...itemProps(letter)} />}
        />
      )}

      {/* Waits for the resumes when sent about one, so it opens on it. */}
      <CoverLetterComposer
        open={composing && (!wantedRun || runs !== null)}
        onClose={closeComposer}
        client={cover}
        runs={tailored}
        initialRunId={wantedRun ?? undefined}
        availability={available}
        onWritten={written}
      />
      <LetterDialog
        letterId={wantedLetter}
        client={cover}
        onClose={() => setParam('letter', null)}
      />
    </div>
  );
}
