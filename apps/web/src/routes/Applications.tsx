import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import {
  IconArchive,
  IconBriefcase,
  IconChartBar,
  IconDownload,
  IconFileImport,
  IconLayoutKanban,
  IconList,
  IconPlus,
  IconSearch,
  IconX,
} from '@tabler/icons-react';
import {
  ApplicationStageSchema,
  InsightsPeriodSchema,
  isClosedStage,
  toApplicationSummary,
  type ApplicationPatch,
  type ApplicationStage,
  type ApplicationSummary,
  type ApplicationView,
} from '@resumegraph/core';
import { Button } from '@/components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useIsMobile } from '@/hooks/use-mobile';
import { track } from '../analytics.js';
import {
  createAccountClient,
  createApplicationClient,
  createCoverLetterClient,
  createResumeClient,
  type ApplicationClient,
} from '../api.js';
import type { LibraryView } from '../components/LibraryViewsMenu.js';
import { applicationsCsv } from '../features/applications/exportCsv.js';
import { saveBlob } from '../features/interviews/rounds.js';
import { ApplicationBoard } from '../features/applications/ApplicationBoard.js';
import { ApplicationCard } from '../features/applications/ApplicationCard.js';
import {
  ApplicationDetail,
  type DetailTab,
} from '../features/applications/ApplicationDetail.js';
import { ApplicationDrawer } from '../features/applications/ApplicationDrawer.js';
import {
  ApplicationList,
  type ListSort,
  type SortDir,
} from '../features/applications/ApplicationList.js';
import { matchesSearch } from '../features/applications/board.js';
import { stageLabel } from '../features/applications/labels.js';
import { useApplications } from '../features/applications/useApplications.js';
import { useDocumentLinks } from '../features/applications/documentLinks.js';
import {
  NextRoundsProvider,
  useNextRounds,
} from '../features/interviews/nextRounds.js';
import { InsightsView } from '../features/insights/InsightsView.js';
import { ReminderSheet } from '../features/reminders/ReminderSheet.js';
import { UpNextBell } from '../features/reminders/UpNextPanel.js';
import { useUpNext } from '../features/reminders/upNext.js';
import {
  ImportRunsSheet,
  untrackedRuns,
} from '../features/applications/ImportRunsSheet.js';
import {
  useLibrary,
  type ApplicationLibrary,
} from '../features/applications/useLibrary.js';
import { m } from '../i18n/index.js';
import { Alert } from '@/components/ui/alert';
import { LoadingState } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';
import { cn } from '@/lib/utils';
import {
  PAGE,
  PAGE_HEAD,
  PAGE_LEDE,
  PAGE_TITLE,
  PAGE_TOOLS,
} from '@/components/page';
import { useSettled } from '../hooks/useSettled.js';
import { ExtensionPromo } from '../features/extension/ExtensionPromo.js';

export interface ApplicationsProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: ApplicationClient;
  /** Likewise: the library reads that name and offer documents. */
  library?: ApplicationLibrary;
}

function libraryClient(): ApplicationLibrary {
  const resumes = createResumeClient();
  const letters = createCoverLetterClient();
  return {
    listRuns: () => resumes.listRuns(),
    listCoverLetters: () => letters.listCoverLetters(),
    getRun: (id) => resumes.getRun(id),
    getRunJob: (id) => resumes.getRunJob(id),
  };
}

const BANNER_KEY = 'cvgs.applications.import-banner';

function bannerDismissed(): boolean {
  try {
    return localStorage.getItem(BANNER_KEY) === 'dismissed';
  } catch {
    return false;
  }
}

function dismissBanner() {
  try {
    localStorage.setItem(BANNER_KEY, 'dismissed');
  } catch {
    /* Dismissed for this visit only. */
  }
}

type View = 'board' | 'list' | 'insights';
const VIEW_KEY = 'cvgs.applications.view';
const SORTS: readonly ListSort[] = [
  'role',
  'stage',
  'applied',
  'posted',
  'asked',
  'activity',
];
const TABS: readonly DetailTab[] = [
  'overview',
  'documents',
  'interviews',
  'notes',
  'posting',
];

function rememberedView(): View | null {
  try {
    const value = localStorage.getItem(VIEW_KEY);
    return value === 'board' || value === 'list' || value === 'insights'
      ? value
      : null;
  } catch {
    return null;
  }
}

function rememberView(view: View) {
  try {
    localStorage.setItem(VIEW_KEY, view);
  } catch {
    /* The view still switches; it just is not remembered on this device. */
  }
}

/**
 * Applications: every job the candidate is pursuing, as a board by stage or a
 * sortable list, each opening its details beside the page. Every choice — the
 * view, the search, the filter, the sort, the open application and its tab —
 * lives in the address, so a reload or a link brings it back.
 */
export function Applications({
  client: injected,
  library: injectedLibrary,
}: ApplicationsProps) {
  const links = useDocumentLinks();
  const [client] = useState(
    () => injected ?? links.client ?? createApplicationClient(),
  );
  const [library] = useState(() => injectedLibrary ?? libraryClient());
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const narrow = useIsMobile();

  const archivedView: LibraryView =
    params.get('archived') === '1' ? 'archived' : 'active';
  const query = params.get('q') ?? '';
  const viewParam = params.get('view');
  const view: View =
    (viewParam === 'board' || viewParam === 'list' || viewParam === 'insights'
      ? viewParam
      : null) ??
    rememberedView() ??
    (narrow ? 'list' : 'board');
  const stageFilter = ApplicationStageSchema.safeParse(
    params.get('stage'),
  ).data;
  const sort: ListSort = (SORTS as string[]).includes(params.get('sort') ?? '')
    ? (params.get('sort') as ListSort)
    : 'activity';
  const dir: SortDir = params.get('dir') === 'asc' ? 'asc' : 'desc';
  const tab: DetailTab = (TABS as string[]).includes(params.get('tab') ?? '')
    ? (params.get('tab') as DetailTab)
    : 'overview';

  const sending = params.get('send') === '1';
  const importing = params.get('import');
  const adding = pathname === '/applications/new';
  const openId =
    !adding && pathname.startsWith('/applications/')
      ? decodeURIComponent(pathname.slice('/applications/'.length))
      : null;

  const setParam = useCallback(
    (values: Record<string, string | null>) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          for (const [key, value] of Object.entries(values)) {
            if (value === null || value === '') next.delete(key);
            else next.set(key, value);
          }
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  const { state, reload, moveStage, create, update, archive, remove, upsert } =
    useApplications(client, archivedView === 'archived');
  const settled = useSettled(state.status !== 'loading');
  const [editing, setEditing] = useState<ApplicationSummary | null>(null);
  const [detailKey, setDetailKey] = useState(0);
  const [bannerHidden, setBannerHidden] = useState(bannerDismissed);
  const nextRounds = useNextRounds(client, archivedView === 'active');
  const upNext = useUpNext();
  const [remindering, setRemindering] = useState(false);

  /* The library is read for the import sheet and the banner offering it. */
  const runs = useLibrary(
    library,
    archivedView === 'active' &&
      (importing !== null || !bannerHidden || state.status === 'ready'),
  );
  const tracked = useMemo(() => {
    const ids = new Set(
      links.links.filter((l) => l.kind === 'resume').map((l) => l.id),
    );
    if (state.status === 'ready') {
      for (const item of state.items)
        for (const doc of item.documents)
          if (doc.kind === 'resume') ids.add(doc.id);
    }
    return ids;
  }, [links.links, state]);
  const untracked =
    runs.state.status === 'ready'
      ? untrackedRuns(runs.state.runs, tracked).length
      : 0;

  const shown = useMemo(
    () =>
      state.status === 'ready'
        ? state.items.filter(
            (item) =>
              matchesSearch(item, query) &&
              (view !== 'list' || !stageFilter || item.stage === stageFilter),
          )
        : [],
    [state, query, view, stageFilter],
  );

  const go = (to: string, keep: Record<string, string | null> = {}) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(keep)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    navigate({ pathname: to, search: next.toString() });
  };
  const openDetail = (item: { id: string }) =>
    go(`/applications/${encodeURIComponent(item.id)}`, { tab: null });
  const closeOverlay = () => go('/applications', { tab: null, send: null });
  const openImport = () => setParam({ import: 'all' });

  const actions = {
    onEdit: openDetail,
    onMove: (item: ApplicationSummary, stage: ApplicationStage) => {
      track('application-moved');
      moveStage(item.id, stage)
        .then(() => {
          upNext.refresh();
          /* Applied is the moment to note what was sent; never in the way. */
          if (stage === 'applied' && !item.submission) {
            toast(m.track_moved_applied({ company: item.company }), {
              action: {
                label: m.track_sent_record(),
                onClick: () =>
                  go(`/applications/${encodeURIComponent(item.id)}`, {
                    tab: 'documents',
                    send: '1',
                  }),
              },
            });
          }
        })
        .catch(() => toast.error(m.track_move_failed()));
    },
    onArchive: (item: ApplicationSummary, archived: boolean) =>
      archive(item.id, archived),
    onDelete: (item: ApplicationSummary) => remove(item.id),
  };

  const chooseView = (next: View) => {
    rememberView(next);
    setParam({ view: next });
  };

  /* "/" jumps to the search, unless the candidate is already typing. */
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey)
        return;
      const target = event.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        target?.closest('input, textarea, select, [role="dialog"]')
      )
        return;
      event.preventDefault();
      search.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  /* In progress: applied and on, not yet closed or accepted. */
  const active =
    state.status === 'ready'
      ? state.items.filter(
          (item) =>
            item.stage !== 'saved' &&
            item.stage !== 'accepted' &&
            !isClosedStage(item.stage),
        ).length
      : 0;

  const header = (
    <header className={PAGE_HEAD}>
      <div>
        <h1 className={PAGE_TITLE}>
          {archivedView === 'archived'
            ? m.track_title_archived()
            : m.track_title()}
        </h1>
        {archivedView === 'active' && state.status === 'ready' && (
          <p className={PAGE_LEDE}>
            {m.track_lede_active({ count: active })}
            {nextRounds.thisWeek > 0 &&
              ` · ${m.track_lede_rounds({ count: nextRounds.thisWeek })}`}
          </p>
        )}
        {archivedView === 'active' && (
          <p className="mt-1.5">
            <ExtensionPromo />
          </p>
        )}
        {archivedView === 'archived' && (
          <p className={PAGE_LEDE}>
            {m.lib_archived_lede()}{' '}
            <Button
              variant="link"
              className="h-auto p-0"
              onClick={() => setParam({ archived: null })}
            >
              {m.track_back()}
            </Button>
          </p>
        )}
      </div>
      <div className={cn(PAGE_TOOLS, 'w-full sm:w-auto')}>
        <InputGroup className="min-w-0 flex-1 max-sm:basis-full sm:w-64 sm:flex-none">
          <InputGroupInput
            ref={search}
            type="search"
            value={query}
            aria-label={m.track_search_label()}
            placeholder={m.track_search_placeholder()}
            onChange={(e) => setParam({ q: e.target.value })}
          />
          <InputGroupAddon>
            <IconSearch />
          </InputGroupAddon>
          <InputGroupAddon align="inline-end" className="max-sm:hidden">
            <kbd
              className="rounded-[4px] border px-1.5 font-sans text-[11px] leading-4 font-semibold text-(--color-text-muted)"
              title={m.track_search_shortcut()}
            >
              /
            </kbd>
          </InputGroupAddon>
        </InputGroup>
        {archivedView === 'active' && (
          <UpNextBell
            onAdd={() => setRemindering(true)}
            onChanged={() => void reload()}
          />
        )}
        {/* What a tracker is most often asked for beyond itself: the list,
            in a spreadsheet. Exactly what is shown — filters and search
            apply — built in the browser, so nothing is sent anywhere. */}
        {archivedView === 'active' && (
          <Button
            variant="outline"
            size="lg"
            disabled={shown.length === 0}
            title={m.track_export_title()}
            onClick={() =>
              saveBlob(
                new Blob([applicationsCsv(shown)], {
                  type: 'text/csv;charset=utf-8',
                }),
                `applications-${new Date().toISOString().slice(0, 10)}.csv`,
              )
            }
          >
            <IconDownload />
            <span className="max-sm:sr-only">{m.track_export()}</span>
          </Button>
        )}
        {archivedView === 'active' && (
          <Button
            size="lg"
            className="max-sm:flex-1"
            onClick={() => go('/applications/new')}
          >
            <IconPlus />
            {m.track_add()}
          </Button>
        )}
      </div>
    </header>
  );

  /* Board, List and Insights as tabs under the header, as the page's views. */
  const viewTabs = archivedView === 'active' && (
    <Tabs value={view} onValueChange={(next) => chooseView(next as View)}>
      <TabsList
        variant="line"
        aria-label={m.track_title()}
        className="h-10 w-full justify-start gap-6 rounded-none border-b p-0"
      >
        {(
          [
            ['board', IconLayoutKanban, m.track_view_board()],
            ['list', IconList, m.track_view_list()],
            ['insights', IconChartBar, m.track_view_insights()],
          ] as const
        ).map(([value, Icon, label]) => (
          <TabsTrigger
            key={value}
            value={value}
            className="h-full flex-none px-0 text-[0.8125rem] after:bottom-[-1px] after:bg-primary data-active:font-semibold"
          >
            <Icon />
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );

  let body;
  if (state.status === 'loading') {
    body = <LoadingState label={m.track_loading()} />;
  } else if (state.status === 'failed') {
    body = (
      <Alert variant="destructive" className="flex items-center gap-3">
        {m.track_load_failed()}
        <Button variant="outline" size="sm" onClick={() => void reload()}>
          {m.track_retry()}
        </Button>
      </Alert>
    );
  } else if (state.items.length === 0) {
    body =
      archivedView === 'archived' ? (
        <EmptyState icon={IconArchive} title={m.lib_empty_archived_title()}>
          {m.track_empty_archived()}
        </EmptyState>
      ) : (
        <EmptyState
          icon={IconBriefcase}
          title={m.track_empty_title()}
          steps={[m.track_empty_step_1(), m.track_empty_step_2()]}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => go('/applications/new')}>
                <IconPlus />
                {m.track_add()}
              </Button>
              {untracked > 0 && (
                <Button variant="outline" onClick={openImport}>
                  <IconFileImport />
                  {m.track_import_action()}
                </Button>
              )}
            </div>
          }
        >
          {m.track_empty()}
        </EmptyState>
      );
  } else if (shown.length === 0 && view !== 'list') {
    body = (
      <EmptyState
        icon={IconSearch}
        title={m.track_no_results({ query })}
        action={
          <Button
            variant="outline"
            onClick={() => setParam({ q: null, stage: null })}
          >
            {m.track_clear_search()}
          </Button>
        }
      >
        {m.track_no_results_hint()}
      </EmptyState>
    );
  } else if (archivedView === 'archived') {
    body = (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-3">
        {shown.map((item) => (
          <ApplicationCard
            key={item.id}
            item={item}
            now={new Date()}
            draggable={false}
            {...actions}
          />
        ))}
      </div>
    );
  } else if (view === 'insights') {
    body = (
      <InsightsView
        client={client}
        period={
          InsightsPeriodSchema.safeParse(params.get('period')).data ?? '30d'
        }
        onPeriod={(period) => setParam({ period })}
        onSetGoal={async (goal) => {
          await createAccountClient().updateMe({
            weekly_application_goal: goal,
          });
        }}
      />
    );
  } else if (view === 'list') {
    body = (
      <div className="grid gap-3">
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label={m.track_col_stage()}
        >
          <Button
            size="sm"
            variant={stageFilter ? 'ghost' : 'secondary'}
            aria-pressed={!stageFilter}
            onClick={() => setParam({ stage: null })}
          >
            {m.track_all_stages()}
          </Button>
          {ApplicationStageSchema.options.map((stage) => (
            <Button
              key={stage}
              size="sm"
              variant={stageFilter === stage ? 'secondary' : 'ghost'}
              aria-pressed={stageFilter === stage}
              onClick={() => setParam({ stage })}
            >
              {stageLabel(stage)}
            </Button>
          ))}
          {/* Archived applications, out of the way at the row's end. */}
          <Button
            size="sm"
            variant="ghost"
            className="ms-auto text-(--color-text-muted)"
            onClick={() => setParam({ archived: '1', stage: null })}
          >
            <IconArchive />
            {m.views_archived()}
          </Button>
        </div>
        {/* The filters stay above an empty result, so another stage is
            one click away. */}
        {shown.length === 0 ? (
          query.trim() ? (
            <EmptyState
              icon={IconSearch}
              title={m.track_no_results({ query })}
              action={
                <Button
                  variant="outline"
                  onClick={() => setParam({ q: null, stage: null })}
                >
                  {m.track_clear_search()}
                </Button>
              }
            >
              {m.track_no_results_hint()}
            </EmptyState>
          ) : (
            <EmptyState
              icon={IconSearch}
              title={m.track_no_stage({
                stage: stageFilter ? stageLabel(stageFilter) : '',
              })}
              action={
                <Button
                  variant="outline"
                  onClick={() => setParam({ stage: null })}
                >
                  {m.track_all_stages()}
                </Button>
              }
            >
              {m.track_no_stage_hint()}
            </EmptyState>
          )
        ) : (
          <ApplicationList
            items={shown}
            sort={sort}
            dir={dir}
            onSort={(nextSort, nextDir) =>
              setParam({ sort: nextSort, dir: nextDir })
            }
            onOpen={openDetail}
          />
        )}
      </div>
    );
  } else {
    body = (
      <ApplicationBoard
        items={shown}
        onAdd={() => go('/applications/new')}
        onShowSaved={() => setParam({ view: 'list', stage: 'saved' })}
        {...actions}
      />
    );
  }

  const banner = archivedView === 'active' &&
    !bannerHidden &&
    untracked > 0 &&
    state.status === 'ready' &&
    state.items.length > 0 && (
      <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-muted/40 px-4 py-3 text-sm">
        <IconFileImport
          aria-hidden="true"
          className="size-4 shrink-0 text-primary"
        />
        <p className="min-w-[12rem] flex-1">
          {m.track_import_banner({ count: untracked })}
        </p>
        <Button size="sm" variant="outline" onClick={openImport}>
          {m.track_import_action()}
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={m.track_import_dismiss()}
          onClick={() => {
            dismissBanner();
            setBannerHidden(true);
          }}
        >
          <IconX />
        </Button>
      </div>
    );

  if (!settled) return <LoadingState label={m.track_loading()} />;

  return (
    <NextRoundsProvider value={nextRounds.next}>
      <div data-slot="page" className={PAGE}>
        {header}
        {viewTabs}
        {banner}
        {body}
        <ReminderSheet
          open={remindering}
          applications={
            state.status === 'ready'
              ? state.items.map((i) => ({
                  id: i.id,
                  title: i.title,
                  company: i.company,
                }))
              : []
          }
          onClose={() => setRemindering(false)}
          onSubmit={async (reminder) => {
            await client.createReminder(reminder);
            upNext.refresh();
          }}
        />

        <ApplicationDetail
          client={client}
          id={openId}
          tab={tab}
          onTab={(next) => setParam({ tab: next === 'overview' ? null : next })}
          onClose={closeOverlay}
          onEdit={(detail) => setEditing(toApplicationSummary(detail))}
          onChanged={(detail: ApplicationView) => upsert(detail)}
          onFailed={(message) => toast.error(message)}
          library={library}
          sending={sending}
          onSending={(open) => setParam({ send: open ? '1' : null })}
          refreshToken={detailKey}
          onRoundsChanged={() => {
            nextRounds.refresh();
            upNext.refresh();
          }}
        />
        <ImportRunsSheet
          open={importing !== null}
          client={client}
          state={runs.state}
          tracked={tracked}
          only={importing && importing !== 'all' ? importing : undefined}
          onClose={() => setParam({ import: null })}
          onImported={(result) => {
            if (result.created.length === 0) return;
            track('application-added');
            toast.success(
              m.track_import_done({ count: result.created.length }),
            );
            links.refresh();
            void reload();
          }}
        />
        <ApplicationDrawer
          open={adding || editing !== null}
          editing={editing ?? undefined}
          onClose={() => (editing ? setEditing(null) : closeOverlay())}
          onCreate={async (input) => {
            const created = await create(input);
            track('application-added');
            go(`/applications/${encodeURIComponent(created.id)}`);
            return created;
          }}
          onUpdate={async (item, patch: ApplicationPatch) => {
            const updated = await update(item.id, item.version, patch);
            setDetailKey((k) => k + 1);
            return updated;
          }}
          onConflict={async (item) => {
            const fresh = await client.get(item.id);
            return fresh ? toApplicationSummary(fresh) : null;
          }}
        />
      </div>
    </NextRoundsProvider>
  );
}
