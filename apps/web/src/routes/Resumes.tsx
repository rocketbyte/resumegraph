import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  TEMPLATES,
  TemplateIdSchema,
  type CoverLetterSummary,
  type RunSummary,
} from '@resumegraph/core';
import {
  createBlankRunClient,
  createCoverLetterClient,
  createResumeClient,
  type BlankRunClient,
  type CoverLetterClient,
  type ResumeClient,
} from '../api.js';
import { titleOf } from '../documentTitle.js';
import { DocumentCard } from '../components/DocumentCard.js';
import { DocumentRow } from '../components/DocumentRow.js';
import {
  LayoutToggle,
  useLibraryLayout,
} from '../features/library/LayoutToggle.js';
import { LibraryGroups } from '../features/library/LibraryGroups.js';
import { NewDocumentCard } from '../components/NewDocumentCard.js';
import { editorPath } from './documentRoutes.js';
import { StartResumeDialog } from '../components/StartResumeDialog.js';
import {
  LibraryViewsMenu,
  type LibraryView,
} from '../components/LibraryViewsMenu.js';
import { m, rich } from '../i18n/index.js';
import {
  IconArchive,
  IconArrowRight,
  IconFileText,
  IconSearch,
} from '@tabler/icons-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { buttonVariants } from '@/components/ui/button';
import { LoadingState } from '@/components/LoadingState';
import { Card } from '@/components/Card';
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
 * original means the resume the candidate UPLOADED before anything was tailored
 * — the opposite end of the product from a blank page.
 */
const origins = (): readonly { value: Origin; label: string }[] => [
  { value: 'all', label: m.lib_filter_all() },
  { value: 'tailored', label: m.lib_filter_tailored() },
  { value: 'scratch', label: m.lib_filter_blank() },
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
  const origin = filterFrom<Origin>(params.get('origin'), origins());
  const query = params.get('q')?.trim().toLowerCase() ?? '';
  /* Anything but a known view is the default one, for the reason `filterFrom`
     records: a mistyped address must never look like an empty library. */
  const view: LibraryView =
    params.get('view') === 'archived' ? 'archived' : 'active';

  /*
   * `?start=1` opens "start a new resume" on arrival — the landing page's
   * template gallery links here — on an empty library as well as a full one,
   * which the tile alone cannot. A `?template=` the editor would refuse is
   * dropped, so a stale link still opens the dialog, just without a template.
   */
  const navigate = useNavigate();
  const starting = params.get('start') === '1';
  const parsedTemplate = TemplateIdSchema.safeParse(params.get('template'));
  const startTemplate = parsedTemplate.success
    ? parsedTemplate.data
    : undefined;
  const startClient = useMemo(
    () => blankClient ?? createBlankRunClient(),
    [blankClient],
  );
  const closeStart = useCallback(() => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const key of ['start', 'template', 'from']) next.delete(key);
        return next;
      },
      { replace: true },
    );
  }, [setParams]);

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
   * be one request per resume for a fact a single listing answers. Its own
   * effect rather than a chained `then`, so a slow or failing letters listing
   * cannot hold up or break the documents this screen is actually for.
   *
   * A failure is not surfaced: with no letters known, every finished resume is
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
      /* A letter written from a posting belongs to no resume. */
      if (letter.run_id && !map.has(letter.run_id)) {
        map.set(letter.run_id, letter);
      }
    }
    return map;
  }, [letters]);

  // Filtering is client-side over the already-loaded summaries: the list is
  // owner-scoped and summary-only, and there is no server search endpoint.
  /* Nothing to filter or lay out yet: the first-use screen stands alone. */
  const noDocuments = runs?.length === 0;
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
       * have. The role stays in the match as well: a renamed tailored resume is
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

  const [layout, chooseLayout] = useLibraryLayout(
    'cvgs.library.layout',
    runs?.length ?? 0,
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

  const settled = useSettled(visible !== null || error);

  const forget = useCallback((runId: string) => {
    setRuns((current) => current?.filter((r) => r.run_id !== runId) ?? null);
    setLetters((current) => current.filter((l) => l.run_id !== runId));
  }, []);

  if (!settled) return <LoadingState label={m.lib_loading()} />;

  return (
    <div data-slot="page" className={PAGE}>
      <header className={PAGE_HEAD}>
        <div>
          <h1 className={PAGE_TITLE}>
            {view === 'archived' ? m.lib_title_archived() : m.lib_title()}
          </h1>
          {/*
           * This used to say "Each one is written for a single job, from what
           * you have actually done", which stopped being true the day the blank
           * page shipped — the screen was telling a candidate looking at a
           * document they wrote themselves that the product had tailored it.
           */}
          {query ? (
            <p className={PAGE_LEDE}>
              {m.lib_matching({ query: params.get('q') ?? '' })}
            </p>
          ) : view === 'active' ? (
            visible &&
            !noDocuments && (
              <p className={PAGE_LEDE}>
                {m.lib_lede_count({ count: visible.length })}
              </p>
            )
          ) : (
            view === 'archived' && (
              <p className={PAGE_LEDE}>
                {m.lib_archived_lede()}{' '}
                <button
                  type="button"
                  className={PAGE_BACK}
                  onClick={() => setView('active')}
                >
                  {m.lib_back_to_mine()}
                </button>
              </p>
            )
          )}
        </div>
        {/* Tailoring is reached from the sidebar's own row, so this screen
            does not repeat it as a second control for one destination. */}
        <div className={PAGE_TOOLS}>
          {/* Sorting one document is noise: the controls come with the second. */}
          {(runs?.length ?? 0) > 1 && (
            <>
              <ToggleGroup
                variant="segmented"
                aria-label={m.lib_filter_label()}
                value={[origin]}
                onValueChange={(next) => {
                  if (next[0]) setFilter(next[0] as Origin);
                }}
              >
                {origins().map((option) => (
                  <ToggleGroupItem key={option.value} value={option.value}>
                    {option.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <LayoutToggle layout={layout} onChange={chooseLayout} />
            </>
          )}
          <LibraryViewsMenu view={view} onView={setView} />
        </div>
      </header>

      {error ? (
        <Card>
          <p className="text-(--color-text-muted)">{m.lib_load_failed()}</p>
        </Card>
      ) : visible === null ? (
        <LoadingState label={m.lib_loading()} />
      ) : visible.length === 0 ? (
        view === 'archived' && !query && origin === 'all' ? (
          <EmptyState icon={IconArchive} title={m.lib_empty_archived_title()}>
            {m.lib_empty_archived()}
          </EmptyState>
        ) : runs?.length ? (
          <EmptyState icon={IconSearch} title={m.lib_empty_match_title()}>
            {m.lib_empty_match()}
          </EmptyState>
        ) : (
          /*
           * The first thing a new account sees here. It says what a document IS
           * and what starting one costs them — in two sentences, because someone
           * looking at an empty screen is deciding whether to bother, not
           * studying how the pipeline works.
           */
          <EmptyState
            icon={IconFileText}
            title={m.lib_empty_first_title()}
            tailors
            steps={[
              m.lib_empty_first_step_1(),
              m.lib_empty_first_step_2(),
              m.lib_empty_first_step_3(),
            ]}
            action={
              /*
               * Tailoring leads, and the other two ways in sit beside it: a
               * blank page or a resume they already have, through the same
               * dialog the New resume tile opens (`?start=1`).
               */
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link to="/resumes/new" className={buttonVariants()}>
                  {m.lib_empty_first_cta()}
                  <IconArrowRight size={18} />
                </Link>
                <Link
                  to="?start=1"
                  className={buttonVariants({ variant: 'outline' })}
                >
                  {m.lib_empty_first_alt()}
                </Link>
              </div>
            }
            footnote={
              <>
                {rich(m.lib_empty_first_footnote, {
                  profile: (
                    <Link to="/global-resume">
                      {m.lib_career_profile_link()}
                    </Link>
                  ),
                })}
              </>
            }
          >
            {m.lib_empty_first()}
          </EmptyState>
        )
      ) : (
        <LibraryGroups
          items={visible}
          layout={layout}
          keyOf={(run) => run.run_id}
          /*
           * First in the library, and only once there is a library to be first
           * in — the empty state already invites this at length. Last would
           * move as the library grows; first is the same place forever.
           */
          lead={
            view === 'active' ? (
              <NewDocumentCard
                client={blankClient}
                variant={layout === 'grid' ? 'card' : 'row'}
              />
            ) : undefined
          }
          renderCard={(run) => (
            <DocumentCard
              run={run}
              coverLetter={lettersByRun.get(run.run_id)}
              onDeleted={forget}
              onRenamed={retitle}
              onArchived={refile}
              client={resumes}
            />
          )}
          renderRow={(run) => (
            <DocumentRow
              run={run}
              coverLetter={lettersByRun.get(run.run_id)}
              onDeleted={forget}
              onRenamed={retitle}
              onArchived={refile}
              client={resumes}
            />
          )}
        />
      )}

      {starting && (
        <StartResumeDialog
          open
          client={startClient}
          onClose={closeStart}
          templateName={startTemplate && TEMPLATES[startTemplate].name}
          onCreated={(runId) =>
            navigate(editorPath(runId, startTemplate), {
              state: { adoptTemplate: Boolean(startTemplate) },
            })
          }
        />
      )}
    </div>
  );
}
