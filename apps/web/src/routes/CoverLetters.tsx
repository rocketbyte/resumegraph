import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  availability,
  type CoverLetterSummary,
  type CoverLetterView,
  type RunSummary,
} from '@resumegraph/core';
import {
  createCoverLetterClient,
  createResumeClient,
  type CoverLetterClient,
  type ResumeClient,
} from '../api.js';
import {
  useBilling,
  useRefreshUsage,
} from '../features/billing/billingState.js';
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
import { m } from '../i18n/index.js';
import { IconArchive, IconArrowRight, IconMail } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';
import {
  PAGE,
  PAGE_BACK,
  PAGE_HEAD,
  PAGE_LEDE,
  PAGE_TITLE,
  PAGE_TOOLS,
} from '@/components/page';
import { useSettled } from '../hooks/useSettled.js';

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

  const usage = useBilling()?.usage;
  /* By source: the resume chosen may still hold the letter its credit bought. */
  const availabilityFor = useCallback(
    (run?: RunSummary) =>
      usage
        ? availability(usage, 'cover_letter', {
            letterIncluded: run?.letter_included === true,
          })
        : null,
    [usage],
  );
  const refreshUsage = useRefreshUsage();

  const written = useCallback(
    (letter: CoverLetterView) => {
      const { letter: _body, ...summary } = letter;
      setLetters((current) => [summary, ...(current ?? [])]);
      refreshUsage();
      /* The letter may have used the one its resume came with. */
      void resumes
        .listRuns()
        .then(setRuns)
        .catch(() => undefined);
    },
    [refreshUsage, resumes],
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

  const settled = useSettled(shown !== null);

  const itemProps = (letter: CoverLetterSummary) => ({
    letter,
    resumeTitle: letter.run_id ? resumeTitles.get(letter.run_id) : undefined,
    client: cover,
    onOpen: (id: string) => setParam('letter', id),
    onArchived: refile,
    onDeleted: forget,
  });

  if (!settled) return <LoadingState label={m.covers_loading()} />;

  return (
    <div data-slot="page" className={PAGE}>
      <header className={PAGE_HEAD}>
        <div>
          <h1 className={PAGE_TITLE}>
            {view === 'archived' ? m.covers_title_archived() : m.covers_title()}
          </h1>
          {view === 'active' && shown && (
            <p className={PAGE_LEDE}>
              {m.covers_lede_count({ count: shown.length })}
            </p>
          )}
          {view === 'archived' && (
            <p className={PAGE_LEDE}>
              {m.lib_archived_lede()}{' '}
              <button
                type="button"
                className={PAGE_BACK}
                onClick={() => setView('active')}
              >
                {m.covers_back()}
              </button>
            </p>
          )}
        </div>
        <div className={PAGE_TOOLS}>
          <LayoutToggle layout={layout} onChange={chooseLayout} />
          <LibraryViewsMenu view={view} onView={setView} />
        </div>
      </header>

      {shown === null ? (
        <LoadingState label={m.covers_loading()} />
      ) : shown.length === 0 ? (
        view === 'archived' ? (
          <EmptyState icon={IconArchive} title={m.lib_empty_archived_title()}>
            {m.covers_empty_archived()}
          </EmptyState>
        ) : (
          <EmptyState
            icon={IconMail}
            title={m.covers_empty_title()}
            action={
              <Button onClick={() => setComposing(true)}>
                {m.covers_empty_cta()}
                <IconArrowRight size={18} />
              </Button>
            }
          >
            {m.covers_empty()}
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
        availabilityFor={availabilityFor}
        onWritten={written}
        onRefused={refreshUsage}
      />
      <LetterDialog
        letterId={wantedLetter}
        client={cover}
        onClose={() => setParam('letter', null)}
      />
    </div>
  );
}
