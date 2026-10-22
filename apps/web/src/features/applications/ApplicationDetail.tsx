import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  IconArrowBackUp,
  IconCalendarEvent,
  IconConfetti,
  IconDots,
  IconExternalLink,
  IconFlag,
  IconHourglass,
  IconPencil,
  IconPlus,
  IconSend,
  IconTrash,
  IconTrophy,
} from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import {
  CLOSED_STAGES,
  PIPELINE_STAGES,
  annotatePosting,
  isClosedStage,
  lastPipelineStage,
  type ActivityEntry,
  type ApplicationStage,
  type ApplicationView,
  type RunJobView,
} from '@resumegraph/core';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { formatCurrency, formatDate, m } from '../../i18n/index.js';
import type { ApplicationClient } from '../../api.js';
import { daysInStage } from './board.js';
import { stageTone } from './stageTone.js';
import {
  periodLabel,
  sourceLabel,
  stageLabel,
  workModeLabel,
} from './labels.js';
import { useApplication } from './useApplication.js';
import { DocumentsTab } from './ApplicationDocuments.js';
import { InterviewsTab } from '../interviews/InterviewsTab.js';
import { FORM_SHEET } from '@/components/form-sheet';
import { kindLabel } from '../interviews/rounds.js';
import { NextSteps } from '../reminders/NextSteps.js';
import { MarkAppliedSheet } from './MarkAppliedSheet.js';
import { useDocumentLinks } from './documentLinks.js';
import { useLibrary, type ApplicationLibrary } from './useLibrary.js';

/** A tab under the header: sized to its label, underlined in the accent. */
const DETAIL_TAB =
  'h-full flex-none px-0 after:bottom-[-1px] after:bg-primary data-active:font-semibold';
export type DetailTab =
  'overview' | 'documents' | 'interviews' | 'notes' | 'posting';

export interface ApplicationDetailProps {
  client: ApplicationClient;
  /** The application shown; null closes the sheet. */
  id: string | null;
  tab: DetailTab;
  onTab: (tab: DetailTab) => void;
  onClose: () => void;
  onEdit: (view: ApplicationView) => void;
  /** The board keeps its card in step with what changed here. */
  onChanged: (view: ApplicationView) => void;
  onFailed: (message: string) => void;
  library: ApplicationLibrary;
  /** "Record what you sent" is open; held in the address like the tab. */
  sending: boolean;
  onSending: (open: boolean) => void;
  /** Rounds were scheduled, moved or removed: the board's next-round chips follow. */
  onRoundsChanged?: () => void;
  /** Changes when the application was edited elsewhere (the edit sheet): reload it. */
  refreshToken?: number;
}

/**
 * One application, opened beside the board rather than in place of it: the
 * stage, its facts, the notes and the posting, each a tab held in the address.
 */
export function ApplicationDetail({
  client,
  id,
  tab,
  onTab,
  onClose,
  onEdit,
  onChanged,
  onFailed,
  library,
  sending,
  onSending,
  onRoundsChanged,
  refreshToken = 0,
}: ApplicationDetailProps) {
  const narrow = useIsMobile();
  /*
   * One sheet, always mounted, opened and closed by `id` — so it animates in
   * and out. While it closes it keeps showing the application it had.
   */
  const lastId = useRef(id);
  if (id) lastId.current = id;
  const shown = id ?? lastId.current;
  const app = useApplication(client, shown, onChanged);
  const { reload } = app;
  /* Reopening the application it last showed reads it again: the board may
     have moved it meanwhile. A different one loads on its own. */
  const lastOpened = useRef<string | null>(null);
  useEffect(() => {
    if (!id) return;
    if (lastOpened.current === id) void reload();
    lastOpened.current = id;
  }, [id, reload]);
  const seenToken = useRef(refreshToken);
  useEffect(() => {
    if (seenToken.current === refreshToken) return;
    seenToken.current = refreshToken;
    void reload();
  }, [refreshToken, reload]);
  const view = app.state.status === 'ready' ? app.state.view : null;
  const links = useDocumentLinks();
  const docs = useLibrary(
    library,
    view !== null && (tab === 'documents' || sending),
  );
  const analysis = usePostingAnalysis(
    library,
    tab === 'posting' && view ? analysedRun(view) : undefined,
  );

  /* Links move chips in the library: the index is refreshed after each. */
  const relink = async (work: () => Promise<void>) => {
    await work();
    links.refresh();
  };

  const attempt = async (work: () => Promise<void>) => {
    try {
      await work();
    } catch {
      onFailed(m.track_action_failed());
    }
  };

  return (
    <Sheet
      open={id !== null}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent
        side={narrow ? 'bottom' : 'right'}
        closeLabel={m.common_close()}
        className={cn(
          FORM_SHEET,
          'data-[side=bottom]:max-h-[94dvh] data-[side=right]:sm:max-w-2xl',
        )}
      >
        {app.state.status === 'loading' && (
          <div className="grid gap-3 p-6" aria-busy="true">
            <SheetTitle className="sr-only">
              {m.track_detail_loading()}
            </SheetTitle>
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}
        {(app.state.status === 'missing' || app.state.status === 'failed') && (
          <div className="grid gap-3 p-6">
            <SheetTitle>
              {app.state.status === 'missing'
                ? m.track_detail_missing()
                : m.track_load_failed()}
            </SheetTitle>
            {app.state.status === 'failed' && (
              <Button variant="outline" onClick={() => void app.reload()}>
                {m.track_retry()}
              </Button>
            )}
          </div>
        )}
        {view && (
          <Fragment key={view.id}>
            <SheetHeader className="gap-4 px-6 pt-6 pb-5">
              <div className="flex items-start gap-3 pr-10">
                <span
                  aria-hidden="true"
                  className="flex size-10 flex-none items-center justify-center rounded-md bg-(--color-accent-weak) text-base font-bold text-(--color-accent-ink)"
                >
                  {(
                    Array.from(view.company.trim())[0] ?? ''
                  ).toLocaleUpperCase()}
                </span>
                <div className="grid min-w-0 gap-1">
                  <SheetTitle className="font-heading text-xl leading-tight font-semibold">
                    {view.title}
                  </SheetTitle>
                  <SheetDescription>
                    {[
                      view.company,
                      view.location,
                      view.work_mode && workModeLabel(view.work_mode),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </SheetDescription>
                </div>
                <div className="ml-auto flex shrink-0 items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={m.track_edit()}
                    title={m.track_edit()}
                    onClick={() => onEdit(view)}
                  >
                    <IconPencil />
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={m.track_menu_label()}
                        />
                      }
                    >
                      <IconDots />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEdit(view)}>
                        <IconPencil />
                        {m.track_edit()}
                      </DropdownMenuItem>
                      {!isClosedStage(view.stage) && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuGroup>
                            <DropdownMenuLabel>
                              {m.track_close_as()}
                            </DropdownMenuLabel>
                            {CLOSED_STAGES.map((stage) => (
                              <DropdownMenuItem
                                key={stage}
                                onClick={() =>
                                  void attempt(() => app.moveStage(stage))
                                }
                              >
                                <IconFlag />
                                {stageLabel(stage)}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuGroup>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              <StageControl
                view={view}
                onMove={(stage) => void attempt(() => app.moveStage(stage))}
              />
              <NextAction
                view={view}
                onTab={onTab}
                onSending={() => {
                  onTab('documents');
                  onSending(true);
                }}
                onEdit={() => onEdit(view)}
                onMove={(stage) => void attempt(() => app.moveStage(stage))}
              />
            </SheetHeader>

            <Tabs
              value={tab}
              onValueChange={(value) => onTab(value as DetailTab)}
              className="min-h-0 flex-1 gap-0"
            >
              <TabsList
                variant="line"
                className="h-10 w-full justify-start gap-5 rounded-none border-b px-6 max-sm:h-11 max-sm:overflow-x-auto max-sm:px-3 max-sm:[scrollbar-width:none] max-sm:[&>*]:flex-none"
              >
                <TabsTrigger value="overview" className={DETAIL_TAB}>
                  {m.track_tab_overview()}
                </TabsTrigger>
                <TabsTrigger value="documents" className={DETAIL_TAB}>
                  {m.track_tab_documents()}
                  {view.documents.length > 0 && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {view.documents.length}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="interviews" className={DETAIL_TAB}>
                  {m.track_tab_interviews()}
                </TabsTrigger>
                <TabsTrigger value="notes" className={DETAIL_TAB}>
                  {m.track_tab_notes()}
                </TabsTrigger>
                <TabsTrigger value="posting" className={DETAIL_TAB}>
                  {m.track_tab_posting()}
                </TabsTrigger>
              </TabsList>
              <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
                <TabsContent value="overview">
                  <Overview
                    view={view}
                    client={client}
                    onEdit={() => onEdit(view)}
                  />
                </TabsContent>
                <TabsContent value="documents">
                  <DocumentsTab
                    view={view}
                    library={library}
                    state={docs.state}
                    onRetry={docs.reload}
                    onLink={(kind, docId) =>
                      attempt(() => relink(() => app.linkDocument(kind, docId)))
                    }
                    onUnlink={(kind, docId) =>
                      attempt(() =>
                        relink(() => app.unlinkDocument(kind, docId)),
                      )
                    }
                    onRecordSent={() => onSending(true)}
                    onClearSent={() => attempt(() => app.clearSubmission())}
                  />
                </TabsContent>
                <TabsContent value="interviews">
                  <InterviewsTab
                    view={view}
                    client={client}
                    onMove={(stage) => app.moveStage(stage)}
                    onFailed={onFailed}
                    onRoundsChanged={() => {
                      void app
                        .refreshLog()
                        .catch(() => onFailed(m.track_load_failed()));
                      onRoundsChanged?.();
                    }}
                  />
                </TabsContent>
                <TabsContent value="notes">
                  <Notes
                    log={app.log}
                    hasMore={app.hasMore}
                    onMore={() => void attempt(() => app.loadMore())}
                    onAdd={(text) => attempt(() => app.addNote(text))}
                    onEdit={(noteId, text) =>
                      attempt(() => app.editNote(noteId, text))
                    }
                    onRemove={(noteId) => attempt(() => app.removeNote(noteId))}
                  />
                </TabsContent>
                <TabsContent value="posting">
                  <Posting
                    view={view}
                    analysis={analysis}
                    onSave={(text) =>
                      attempt(() =>
                        app.update({ posting_text: text.trim() ? text : null }),
                      )
                    }
                  />
                </TabsContent>
              </div>
            </Tabs>
            <MarkAppliedSheet
              open={sending}
              view={view}
              state={docs.state}
              onClose={() => onSending(false)}
              onSubmit={(submission) =>
                relink(() => app.recordSubmission(submission))
              }
            />
          </Fragment>
        )}
      </SheetContent>
    </Sheet>
  );
}

/**
 * Where the application stands: six equal steps in one row, filled up to the
 * current stage in that stage's colour. Each step is a target — choosing one
 * moves the application there. A closed application shows why, and Reopen.
 */
function StageControl({
  view,
  onMove,
}: {
  view: ApplicationView;
  onMove: (stage: ApplicationStage) => void;
}) {
  if (isClosedStage(view.stage)) {
    const back = lastPipelineStage(view);
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium',
            stageTone(view.stage).badge,
          )}
        >
          <IconFlag className="size-3.5" aria-hidden="true" />
          {m.track_closed_as({ reason: stageLabel(view.stage) })}
        </span>
        <Button variant="outline" size="sm" onClick={() => onMove(back)}>
          <IconArrowBackUp />
          {m.track_reopen()}
        </Button>
      </div>
    );
  }
  const current = PIPELINE_STAGES.indexOf(
    view.stage as (typeof PIPELINE_STAGES)[number],
  );
  const fill = stageTone(view.stage).dot;
  return (
    <div className="grid gap-2">
      <p className="text-xs text-muted-foreground sm:hidden">
        {m.track_step_of({
          step: current + 1,
          total: PIPELINE_STAGES.length,
          stage: stageLabel(view.stage),
        })}
      </p>
      <ol
        aria-label={m.track_stage_control()}
        className="grid grid-cols-6 gap-1.5"
      >
        {PIPELINE_STAGES.map((stage, index) => (
          <li key={stage} className="min-w-0">
            <button
              type="button"
              aria-current={index === current ? 'step' : undefined}
              aria-label={stageLabel(stage)}
              title={
                index === current
                  ? stageLabel(stage)
                  : `${m.track_move_to()} ${stageLabel(stage)}`
              }
              onClick={() => index !== current && onMove(stage)}
              className="group grid w-full gap-1.5 rounded-md py-1 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'h-1.5 rounded-full transition-colors',
                  index <= current
                    ? fill
                    : 'bg-muted group-hover:bg-muted-foreground/25',
                )}
              />
              <span
                className={cn(
                  'hidden truncate text-xs sm:block',
                  index === current
                    ? 'font-medium text-foreground'
                    : index < current
                      ? 'text-muted-foreground'
                      : 'text-muted-foreground/70 group-hover:text-foreground',
                )}
              >
                {stageLabel(stage)}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * The one thing to do next at this stage, said in a sentence with the actions
 * that do it — the way the sheet guides a candidate from saved to an offer.
 */
function NextAction({
  view,
  onTab,
  onSending,
  onEdit,
  onMove,
}: {
  view: ApplicationView;
  onTab: (tab: DetailTab) => void;
  onSending: () => void;
  onEdit: () => void;
  onMove: (stage: ApplicationStage) => void;
}) {
  if (isClosedStage(view.stage)) return null;
  const days = daysInStage(view, new Date());
  const tailor = `/resumes/new?application=${encodeURIComponent(view.id)}`;
  const step: {
    icon: typeof IconSend;
    text: string;
    primary?: { label: string; run: () => void };
    secondary?: { label: string; run?: () => void; to?: string };
  } = (() => {
    switch (view.stage) {
      case 'saved':
        return {
          icon: IconSend,
          text: m.track_next_saved(),
          primary: { label: m.track_next_mark_applied(), run: onSending },
          ...(!view.documents.some((d) => d.kind === 'resume') && {
            secondary: { label: m.track_next_tailor(), to: tailor },
          }),
        };
      case 'applied':
        return {
          icon: IconHourglass,
          text: m.track_next_applied({ days }),
          primary: {
            label: m.track_next_replied(),
            run: () => onMove('screening'),
          },
          secondary: {
            label: m.round_schedule(),
            run: () => onTab('interviews'),
          },
        };
      case 'screening':
        return {
          icon: IconCalendarEvent,
          text: m.track_next_screening(),
          primary: {
            label: m.round_schedule(),
            run: () => onTab('interviews'),
          },
          secondary: {
            label: m.track_next_to_interviewing(),
            run: () => onMove('interviewing'),
          },
        };
      case 'interviewing':
        return {
          icon: IconCalendarEvent,
          text: m.track_next_interviewing(),
          primary: {
            label: m.round_schedule(),
            run: () => onTab('interviews'),
          },
          secondary: {
            label: m.track_next_got_offer(),
            run: () => onMove('offer'),
          },
        };
      case 'offer':
        return {
          icon: IconTrophy,
          text: m.track_next_offer(),
          primary: { label: m.track_next_record_offer(), run: onEdit },
          secondary: {
            label: m.track_next_accept(),
            run: () => onMove('accepted'),
          },
        };
      default:
        return { icon: IconConfetti, text: m.track_next_accepted() };
    }
  })();
  const Icon = step.icon;
  return (
    <div className="flex items-start gap-3 rounded-xl border p-4">
      <span
        aria-hidden="true"
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-lg',
          stageTone(view.stage).badge,
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="grid min-w-0 flex-1 gap-3">
        <p className="pt-1.5 text-sm leading-snug">{step.text}</p>
        {(step.primary || step.secondary) && (
          <div className="flex flex-wrap gap-2">
            {step.primary && (
              <Button size="sm" onClick={step.primary.run}>
                {step.primary.label}
              </Button>
            )}
            {step.secondary &&
              (step.secondary.to ? (
                <Link
                  to={step.secondary.to}
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  {step.secondary.label}
                </Link>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={step.secondary.run}
                >
                  {step.secondary.label}
                </Button>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Every overview section opens the same way: its name, and a quiet way to add to it. */
function SectionHead({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-2">
      <h3 className="font-heading text-sm font-semibold">{title}</h3>
      {action && onAction && (
        <Button
          variant="ghost"
          size="sm"
          className="-mr-2 text-muted-foreground"
          onClick={onAction}
        >
          <IconPlus />
          {action}
        </Button>
      )}
    </div>
  );
}

function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="divide-y rounded-lg border">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="grid grid-cols-[minmax(7rem,35%)_1fr] gap-3 px-4 py-2.5 text-sm"
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 truncate">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const HISTORY_SHOWN = 4;

function Overview({
  view,
  client,
  onEdit,
}: {
  view: ApplicationView;
  client: ApplicationClient;
  onEdit: () => void;
}) {
  const c = view.compensation;
  const money = (amount?: number) =>
    amount === undefined || !c
      ? undefined
      : formatCurrency(amount, c.currency, { maximumFractionDigits: 0 });
  const posted =
    c && (c.posted_min !== undefined || c.posted_max !== undefined)
      ? [money(c.posted_min), money(c.posted_max)].filter(Boolean).join(' – ')
      : undefined;
  /* Only what is known: a row of dashes says nothing a prompt cannot. */
  const facts: [string, ReactNode][] = (
    [
      [m.track_fact_location(), view.location],
      [
        m.track_fact_work_mode(),
        view.work_mode && workModeLabel(view.work_mode),
      ],
      [m.track_fact_source(), view.source && sourceLabel(view.source)],
      [m.track_fact_applied(), view.applied_at && formatDate(view.applied_at)],
      [
        m.track_fact_deadline(),
        view.deadline && formatDate(`${view.deadline}T12:00:00`),
      ],
      [
        m.track_fact_link(),
        view.posting_url && (
          <a
            href={view.posting_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
          >
            {new URL(view.posting_url).hostname}
            <IconExternalLink className="size-3.5" />
          </a>
        ),
      ],
    ] as [string, ReactNode][]
  ).filter(([, value]) => Boolean(value));
  const missing = 6 - facts.length;
  const figures: [string, string | undefined][] = c
    ? (
        [
          [`${m.track_comp_posted()} · ${periodLabel(c.period)}`, posted],
          [m.track_comp_asked(), money(c.asked)],
          [m.track_comp_offer(), money(c.offer?.base)],
        ] as [string, string | undefined][]
      ).filter(([, value]) => value)
    : [];
  const history = [...view.stage_history].reverse();
  const [allHistory, setAllHistory] = useState(false);
  const shown = allHistory ? history : history.slice(0, HISTORY_SHOWN);

  return (
    <div className="grid gap-7">
      <NextSteps view={view} client={client} />

      <section className="grid gap-2">
        <SectionHead
          title={m.track_facts()}
          action={
            facts.length === 0
              ? m.track_facts_add()
              : missing > 0
                ? m.track_facts_add_more()
                : undefined
          }
          onAction={onEdit}
        />
        {facts.length > 0 ? (
          <Facts items={facts} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {m.track_facts_empty()}
          </p>
        )}
      </section>

      <section className="grid gap-2">
        <SectionHead
          title={m.track_compensation()}
          action={figures.length === 0 ? m.track_comp_add() : undefined}
          onAction={onEdit}
        />
        {figures.length > 0 ? (
          <Facts items={figures} />
        ) : (
          <p className="text-sm text-muted-foreground">
            {m.track_comp_empty_hint()}
          </p>
        )}
      </section>

      <section className="grid gap-2">
        <SectionHead title={m.track_history()} />
        <ol className="grid">
          {shown.map((entry, i) => (
            <li
              key={`${entry.at}-${i}`}
              className="relative flex items-center gap-3 py-1.5"
            >
              {i < shown.length - 1 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 left-[4px] h-full w-px bg-border"
                />
              )}
              <span
                aria-hidden="true"
                className={cn(
                  'relative size-[9px] shrink-0 rounded-full ring-3 ring-background',
                  i === 0
                    ? stageTone(entry.stage).dot
                    : 'border border-muted-foreground/40 bg-background',
                )}
              />
              <span
                className={cn(
                  'flex-1 text-sm',
                  i === 0 ? 'font-medium' : 'text-muted-foreground',
                )}
              >
                {stageLabel(entry.stage)}
              </span>
              <time
                dateTime={entry.at}
                className="text-xs text-muted-foreground tabular-nums"
              >
                {formatDate(entry.at)}
              </time>
            </li>
          ))}
        </ol>
        {history.length > HISTORY_SHOWN && (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2 justify-self-start text-muted-foreground"
            aria-expanded={allHistory}
            onClick={() => setAllHistory((v) => !v)}
          >
            {allHistory
              ? m.upnext_show_less()
              : m.upnext_show_all({ count: history.length })}
          </Button>
        )}
      </section>
    </div>
  );
}

function Notes({
  log,
  hasMore,
  onMore,
  onAdd,
  onEdit,
  onRemove,
}: {
  log: ActivityEntry[];
  hasMore: boolean;
  onMore: () => void;
  onAdd: (text: string) => Promise<void>;
  onEdit: (noteId: string, text: string) => Promise<void>;
  onRemove: (noteId: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  async function add() {
    const text = draft.trim();
    if (!text) return;
    setBusy(true);
    await onAdd(text);
    setDraft('');
    setBusy(false);
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <Textarea
          value={draft}
          rows={3}
          maxLength={5000}
          aria-label={m.track_note_add()}
          placeholder={m.track_note_placeholder()}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void add();
            }
          }}
        />
        <div className="flex justify-end">
          <Button
            size="sm"
            disabled={busy || !draft.trim()}
            onClick={() => void add()}
          >
            <IconPlus />
            {m.track_note_add()}
          </Button>
        </div>
      </div>

      {log.length === 0 && (
        <p className="text-sm text-muted-foreground">{m.track_notes_empty()}</p>
      )}
      <ol className="grid gap-3">
        {log.map((entry) =>
          entry.kind === 'note' ? (
            <li key={entry.id} className="grid gap-2 rounded-xl border p-3">
              {editing?.id === entry.id ? (
                <>
                  <Textarea
                    value={editing.text}
                    rows={3}
                    aria-label={m.track_note_edit()}
                    onChange={(e) =>
                      setEditing({ id: entry.id, text: e.target.value })
                    }
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditing(null)}
                    >
                      {m.track_cancel()}
                    </Button>
                    <Button
                      size="sm"
                      disabled={!editing.text.trim()}
                      onClick={() =>
                        void onEdit(entry.id, editing.text.trim()).then(() =>
                          setEditing(null),
                        )
                      }
                    >
                      {m.track_note_save()}
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm whitespace-pre-wrap">{entry.text}</p>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <span>
                      {formatDate(entry.at, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                      {entry.edited_at && ` · ${m.track_note_edited()}`}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="ml-auto"
                      aria-label={m.track_note_edit()}
                      onClick={() =>
                        setEditing({ id: entry.id, text: entry.text })
                      }
                    >
                      <IconPencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={m.track_note_delete()}
                      onClick={() => void onRemove(entry.id)}
                    >
                      <IconTrash />
                    </Button>
                  </div>
                </>
              )}
            </li>
          ) : (
            <li
              key={entry.id}
              className="flex items-center gap-2 px-1 text-xs text-muted-foreground"
            >
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-border"
              />
              {eventText(entry)}
              <span className="ml-auto">{formatDate(entry.at)}</span>
            </li>
          ),
        )}
      </ol>
      {hasMore && (
        <Button
          variant="outline"
          size="sm"
          className="justify-self-center"
          onClick={onMore}
        >
          {m.track_load_more()}
        </Button>
      )}
    </div>
  );
}

function eventText(entry: Exclude<ActivityEntry, { kind: 'note' }>) {
  switch (entry.kind) {
    case 'created':
      return m.track_event_created();
    case 'stage_changed':
      return m.track_event_moved({ stage: stageLabel(entry.to) });
    case 'document_linked':
      return entry.document.kind === 'resume'
        ? m.track_event_resume_linked()
        : m.track_event_letter_linked();
    case 'document_unlinked':
      return entry.document.kind === 'resume'
        ? m.track_event_resume_unlinked()
        : m.track_event_letter_unlinked();
    case 'submitted':
      return m.track_event_submitted();
    case 'interview_scheduled':
      return m.track_event_round_scheduled({
        kind: kindLabel(entry.interview_kind),
      });
    case 'interview_rescheduled':
      return m.track_event_round_rescheduled({
        kind: kindLabel(entry.interview_kind),
      });
    case 'interview_completed':
      return m.track_event_round_completed({
        kind: kindLabel(entry.interview_kind),
      });
    case 'interview_cancelled':
      return m.track_event_round_cancelled({
        kind: kindLabel(entry.interview_kind),
      });
  }
}

/** The run whose analysis marks the posting: what was sent, else a linked resume. */
function analysedRun(view: ApplicationView): string | undefined {
  return (
    view.submission?.run_id ??
    view.documents.find((d) => d.kind === 'resume')?.id
  );
}

/** The posting as that run analysed it; null when there is none to show. */
function usePostingAnalysis(
  library: ApplicationLibrary,
  runId: string | undefined,
) {
  const [analysis, setAnalysis] = useState<RunJobView | null>(null);
  useEffect(() => {
    setAnalysis(null);
    if (!runId) return;
    let alive = true;
    library
      .getRunJob(runId)
      .then((job) => alive && setAnalysis(job))
      /* A resume from a blank page has no posting; the plain text stands. */
      .catch(() => alive && setAnalysis(null));
    return () => {
      alive = false;
    };
  }, [library, runId]);
  return analysis;
}

function Posting({
  view,
  analysis,
  onSave,
}: {
  view: ApplicationView;
  analysis: RunJobView | null;
  onSave: (text: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  /* The analysis marks the text it was run on, so it is only used for that. */
  const analysed =
    analysis && (!view.posting_text || analysis.text === view.posting_text)
      ? analysis
      : null;
  const text = view.posting_text ?? analysed?.text ?? '';
  const editing = draft !== null || !text;

  if (editing) {
    const value = draft ?? '';
    return (
      <div className="grid gap-3">
        {!text && (
          <p className="text-sm text-muted-foreground">
            {m.track_posting_empty()}
          </p>
        )}
        <Textarea
          value={value}
          rows={14}
          maxLength={60000}
          aria-label={m.track_tab_posting()}
          placeholder={m.track_posting_paste()}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          {text && (
            <Button variant="ghost" onClick={() => setDraft(null)}>
              {m.track_cancel()}
            </Button>
          )}
          <Button
            disabled={!value.trim() && !text}
            onClick={() => void onSave(value).then(() => setDraft(null))}
          >
            {m.track_posting_save()}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap justify-end gap-2">
        {view.posting_url && (
          <a
            href={view.posting_url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            <IconExternalLink />
            {m.track_posting_open()}
          </a>
        )}
        <Button variant="outline" size="sm" onClick={() => setDraft(text)}>
          <IconPencil />
          {m.track_posting_edit()}
        </Button>
      </div>
      {analysed && <Coverage analysis={analysed} />}
      <article className="grid max-w-prose gap-3 text-sm leading-relaxed">
        {annotatePosting(text, analysed?.requirements ?? []).map((block, i) => {
          const content = block.spans.map((s, j) =>
            s.mark ? (
              <mark
                key={j}
                className={cn(
                  'rounded-sm px-0.5 text-inherit',
                  s.mark.status === 'evidenced'
                    ? 'bg-primary/15 underline decoration-primary/60 underline-offset-2'
                    : 'bg-amber-200/60 dark:bg-amber-400/25',
                )}
              >
                {s.text}
              </mark>
            ) : (
              <span key={j}>{s.text}</span>
            ),
          );
          if (block.kind === 'heading')
            return (
              <h4 key={i} className="mt-2 font-heading font-medium">
                {content}
              </h4>
            );
          if (block.kind === 'item')
            return (
              <p
                key={i}
                className="relative pl-4 before:absolute before:left-0 before:content-['•']"
              >
                {content}
              </p>
            );
          return <p key={i}>{content}</p>;
        })}
      </article>
    </div>
  );
}

/** How much of the posting the tailored resume evidences, with the legend. */
function Coverage({ analysis }: { analysis: RunJobView }) {
  const covered = analysis.requirements.filter((r) => r.covered).length;
  return (
    <div className="grid gap-2 rounded-xl border bg-muted/40 p-3 text-sm">
      <p className="font-medium">
        {m.track_posting_coverage({
          covered,
          total: analysis.requirements.length,
        })}
      </p>
      <p className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        <mark className="rounded-sm bg-primary/15 px-1 text-inherit underline decoration-primary/60 underline-offset-2">
          {m.posting_evidenced()}
        </mark>
        <mark className="rounded-sm bg-amber-200/60 px-1 text-inherit dark:bg-amber-400/25">
          {m.posting_gap()}
        </mark>
      </p>
    </div>
  );
}
