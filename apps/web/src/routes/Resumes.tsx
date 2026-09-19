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
import { titleOf } from '../documentTitle.js';
import { DocumentCard } from '../components/DocumentCard.js';
import { DocumentRow } from '../components/DocumentRow.js';
import { groupByRecency } from '../features/library/groups.js';
import '../features/library/library.css';
import { NewDocumentCard } from '../components/NewDocumentCard.js';
import {
  LibraryViewsMenu,
  type LibraryView,
} from '../components/LibraryViewsMenu.js';
import {
  Card,
  cx,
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

/**
 * The one question this screen can be asked: how was this document made?
 *
 * Origin is PERMANENT and is what a candidate browses by — a document was
 * tailored to a posting or it was not, and that never changes. A status filter
 * stood beside this for a while and was removed: status is transient, every
 * card already states its own, and a second control in this row pushed the row
 * off a narrow screen to answer a question nobody was asking of the library.
 */
type Origin = 'all' | 'tailored' | 'scratch';

/*
 * The VALUE stays `scratch` and only the label changes: `scratch` is the
 * domain's word for it (`DocumentOriginSchema`), it is what `?origin=` carries,
 * and a link someone already saved should keep working.
 *
 * "Blank" rather than "From scratch", because the tile that makes one of these
 * says `Blank resume` and a filter should be named after the thing it collects.
 * Not "Original": on this very grid a score badge reads "38% original", where
 * original means the résumé the candidate UPLOADED before anything was tailored
 * — the opposite end of the product from a blank page.
 */
const ORIGINS: readonly SegmentOption<Origin>[] = [
  { value: 'all', label: 'All' },
  { value: 'tailored', label: 'Tailored' },
  { value: 'scratch', label: 'Blank' },
];

/**
 * A filter value off the URL, or `all`.
 *
 * An address can be typed, edited and shared, so a value that is not one of
 * ours has to mean something. It means "everything": a library that showed
 * nothing for a mistyped query string would read as an empty library, which is
 * the one answer that would make a candidate think their documents were gone.
 */
function filterFrom<T extends string>(
  raw: string | null,
  allowed: readonly { value: T }[],
): T {
  const match = allowed.find((o) => o.value === raw);
  return match ? match.value : (allowed[0] as { value: T }).value;
}

type Layout = 'grid' | 'list';

const LAYOUT_KEY = 'cvgs.library.layout';
/* Above this, a grid is a wall: the list is the better first view. */
const LIST_ABOVE = 8;

/* How this reader likes the library laid out, on this device. Storage can be
   blocked or cleared, so an unreadable choice is simply no choice. */
function storedLayout(): Layout | null {
  try {
    const value = localStorage.getItem(LAYOUT_KEY);
    return value === 'grid' || value === 'list' ? value : null;
  } catch {
    return null;
  }
}

function storeLayout(layout: Layout): void {
  try {
    localStorage.setItem(LAYOUT_KEY, layout);
  } catch {
    /* Remembered for this visit only. */
  }
}

/** The Resumes library: every document the user has saved + a new-run entry. */
export function Resumes({ client, coverClient, blankClient }: ResumesProps) {
  /* Resolved once and held, because the CARDS need it too — the menu's delete
     goes through the same client this screen lists with, so a test that stubs
     the listing stubs the deletion with it. */
  const [resumes] = useState(() => client ?? createResumeClient());
  const [runs, setRuns] = useState<RunSummary[] | null>(null);
  const [letters, setLetters] = useState<CoverLetterSummary[]>([]);
  const [error, setError] = useState(false);
  /*
   * The filters live in the URL, beside the `q` that already did.
   *
   * Holding them in `useState` while the search term sat in the address meant a
   * reload restored half the view, and a filtered library could not be linked
   * or come back from a refresh. Two short enums cost nothing to put there, and
   * one mechanism for one screen's state is the whole of the reason.
   */
  const [params, setParams] = useSearchParams();
  const origin = filterFrom<Origin>(params.get('origin'), ORIGINS);
  const query = params.get('q')?.trim().toLowerCase() ?? '';
  /* Anything but a known view is the default one, for the reason `filterFrom`
     records: a mistyped address must never look like an empty library. */
  const view: LibraryView =
    params.get('view') === 'archived' ? 'archived' : 'active';

  /* Replace, never push: filtering is not somewhere a candidate navigated TO,
     and a Back button that walks them out through six filter states is a Back
     button that no longer leaves the screen. */
  const setFilter = useCallback(
    (value: Origin) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value === 'all') next.delete('origin');
          else next.set('origin', value);
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const [chosenLayout, setChosenLayout] = useState<Layout | null>(storedLayout);
  const chooseLayout = useCallback((layout: Layout) => {
    setChosenLayout(layout);
    storeLayout(layout);
  }, []);

  const setView = useCallback(
    (value: LibraryView) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value === 'active') next.delete('view');
          else next.set('view', value);
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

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
      if (Boolean(run.archived_at) !== (view === 'archived')) return false;
      /* Absent `origin` predates the field, and every document was tailored
         then — the same reading the schema documents. */
      if (origin !== 'all' && (run.origin ?? 'tailored') !== origin) {
        return false;
      }
      if (!query) return true;
      /*
       * Matched against the title the candidate can SEE, not the raw role.
       *
       * Matching `target_role` alone left a document started from a blank page
       * unfindable by the search box, because that is the one field it does not
       * have. The role stays in the match as well: a renamed tailored résumé is
       * still reachable by the job it was written for.
       */
      return `${titleOf(run)} ${run.target_role ?? ''}`
        .toLowerCase()
        .includes(query);
    });
  }, [runs, origin, query, view]);

  /*
   * Drop a deleted document from the list without re-fetching it.
   *
   * The server has already removed it, so a re-list would return the same
   * answer one round trip later — and the count in the sidebar reads from this
   * same state. Its letters go with it, which is what the server did too: the
   * card for a run that is gone must not keep offering to open a letter written
   * from it.
   */
  /*
   * Retitle a renamed document in place, without re-listing.
   *
   * The server has already stored it, so a re-list would return the same answer
   * one round trip later — the same reasoning `forget` below records for a
   * deletion. `null` is a cleared name: the field goes away and the card falls
   * back to the title its origin implies.
   */
  const retitle = useCallback((runId: string, name: string | null) => {
    setRuns(
      (current) =>
        current?.map((r) =>
          r.run_id === runId
            ? { ...r, ...(name ? { name } : { name: undefined }) }
            : r,
        ) ?? null,
    );
  }, []);

  const layout: Layout =
    chosenLayout ?? ((runs?.length ?? 0) > LIST_ABOVE ? 'list' : 'grid');
  const groups = useMemo(
    () => (visible ? groupByRecency(visible) : []),
    [visible],
  );

  /* Archiving moves a card between views; it stays in the list, flagged. */
  const refile = useCallback((runId: string, archivedAt: string | null) => {
    setRuns(
      (current) =>
        current?.map((r) =>
          r.run_id === runId
            ? { ...r, archived_at: archivedAt ?? undefined }
            : r,
        ) ?? null,
    );
  }, []);

  const forget = useCallback((runId: string) => {
    setRuns((current) => current?.filter((r) => r.run_id !== runId) ?? null);
    setLetters((current) => current.filter((l) => l.run_id !== runId));
  }, []);

  return (
    <div className="section">
      <header className="section__head resumes-head">
        <div>
          <h1>{view === 'archived' ? 'Archived documents' : 'My documents'}</h1>
          {/*
           * This used to say "Each one is written for a single job, from what
           * you have actually done", which stopped being true the day the blank
           * page shipped — the screen was telling a candidate looking at a
           * document they wrote themselves that the product had tailored it.
           */}
          <p className="muted">
            {query ? (
              `Documents matching “${params.get('q')}”.`
            ) : view === 'archived' ? (
              <>
                Put away, not deleted — restore any of them from its menu.{' '}
                <button
                  type="button"
                  className="resumes-head__back"
                  onClick={() => setView('active')}
                >
                  Back to my documents
                </button>
              </>
            ) : (
              'Tailored to a job, or written from scratch — all in one place.'
            )}
          </p>
        </div>
        {/* Tailoring is reached from the sidebar's own row, so this screen
            does not repeat it as a second control for one destination. */}
        <div className="resumes-head__tools">
          <SegmentedControl<Origin>
            options={ORIGINS}
            value={origin}
            onChange={setFilter}
            aria-label="Filter by how the document was made"
          />
          <div className="layout-toggle" role="group" aria-label="Layout">
            {(['grid', 'list'] as const).map((option) => (
              <button
                key={option}
                type="button"
                className={cx(
                  'layout-toggle__opt',
                  layout === option && 'layout-toggle__opt--on',
                )}
                aria-pressed={layout === option}
                aria-label={option === 'grid' ? 'Grid view' : 'List view'}
                title={option === 'grid' ? 'Grid view' : 'List view'}
                onClick={() => chooseLayout(option)}
              >
                <Icon
                  name={option === 'grid' ? 'view_grid' : 'view_list'}
                  size={18}
                />
              </button>
            ))}
          </div>
          <LibraryViewsMenu view={view} onView={setView} />
        </div>
      </header>

      {error ? (
        <Card>
          <p className="muted">Couldn’t load your resumes. Please try again.</p>
        </Card>
      ) : visible === null ? (
        <LoadingState label="Loading your resumes" />
      ) : visible.length === 0 ? (
        view === 'archived' && !query && origin === 'all' ? (
          <EmptyState icon="archive" title="Nothing archived">
            Archive a document from its menu to put it away without deleting it.
          </EmptyState>
        ) : runs?.length ? (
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
                <Link to="/global-resume">career profile</Link> — your career,
                in one place.
              </>
            }
          >
            Paste a job posting and we’ll ask about the parts your experience
            doesn’t already prove. You get a resume written for that job, from
            what you have really done.
          </EmptyState>
        )
      ) : (
        <div className={cx('library', `library--${layout}`)}>
          {groups.map((group, index) => (
            <section
              key={group.key}
              className="library-group"
              aria-label={group.label}
            >
              <h2 className="library-group__title">
                {group.label}
                <span className="library-group__count">
                  {group.items.length}
                </span>
              </h2>
              <ul className={layout === 'grid' ? 'resume-list' : 'doc-rows'}>
                {/*
                 * First in the library, and only once there is a library to be
                 * first in — the empty state already invites this at length.
                 * Last would move as the library grows; first is the same place
                 * forever.
                 */}
                {index === 0 && view === 'active' && (
                  <li>
                    <NewDocumentCard
                      client={blankClient}
                      variant={layout === 'grid' ? 'card' : 'row'}
                    />
                  </li>
                )}
                {group.items.map((run) => (
                  <li key={run.run_id}>
                    {layout === 'grid' ? (
                      <DocumentCard
                        run={run}
                        coverLetter={lettersByRun.get(run.run_id)}
                        onDeleted={forget}
                        onRenamed={retitle}
                        onArchived={refile}
                        client={resumes}
                      />
                    ) : (
                      <DocumentRow
                        run={run}
                        coverLetter={lettersByRun.get(run.run_id)}
                        onDeleted={forget}
                        onRenamed={retitle}
                        onArchived={refile}
                        client={resumes}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
