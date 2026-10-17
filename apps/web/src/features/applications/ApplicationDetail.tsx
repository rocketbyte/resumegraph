import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  IconArrowBackUp,
  IconExternalLink,
  IconFlag,
  IconPencil,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react';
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
} from '@cvgs/core';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import { monogram, monogramHue } from './board.js';
import {
  periodLabel,
  sourceLabel,
  stageLabel,
  workModeLabel,
} from './labels.js';
import { useApplication } from './useApplication.js';
import { DocumentsTab } from './ApplicationDocuments.js';
import { InterviewsTab } from '../interviews/InterviewsTab.js';
import { kindLabel } from '../interviews/rounds.js';
import { NextSteps } from '../reminders/NextSteps.js';
import { MarkAppliedSheet } from './MarkAppliedSheet.js';
import { useDocumentLinks } from './documentLinks.js';
import { useLibrary, type ApplicationLibrary } from './useLibrary.js';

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
        className="gap-0 p-0 data-[side=bottom]:max-h-[94dvh] data-[side=right]:w-full data-[side=right]:sm:max-w-2xl"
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
            <SheetHeader className="gap-4 border-b p-5 pr-12">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  style={
                    { '--hue': monogramHue(view.company) } as CSSProperties
                  }
                  className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[hsl(var(--hue)_70%_92%)] font-heading text-lg font-semibold text-[hsl(var(--hue)_45%_30%)] dark:bg-[hsl(var(--hue)_35%_22%)] dark:text-[hsl(var(--hue)_70%_82%)]"
                >
                  {monogram(view.company)}
                </span>
                <div className="grid min-w-0 gap-1">
                  <SheetTitle className="font-heading text-xl leading-tight">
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
                <Button
                  variant="outline"
                  size="sm"
                  className="ml-auto"
                  onClick={() => onEdit(view)}
                >
                  <IconPencil />
                  {m.track_edit()}
                </Button>
              </div>
              <StageControl
                view={view}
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
                className="w-full justify-start border-b px-5"
              >
                <TabsTrigger value="overview">
                  {m.track_tab_overview()}
                </TabsTrigger>
                <TabsTrigger value="documents">
                  {m.track_tab_documents()}
                  {view.documents.length > 0 && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {view.documents.length}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger value="interviews">
                  {m.track_tab_interviews()}
                </TabsTrigger>
                <TabsTrigger value="notes">{m.track_tab_notes()}</TabsTrigger>
                <TabsTrigger value="posting">
                  {m.track_tab_posting()}
                </TabsTrigger>
              </TabsList>
              <div className="min-h-0 flex-1 overflow-y-auto p-5">
                <TabsContent value="overview">
                  <Overview view={view} client={client} />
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

/** The six pipeline stages as a stepper; closing, and reopening, beside it. */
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
        <Badge
          variant={view.stage === 'rejected' ? 'destructive' : 'secondary'}
        >
          {m.track_closed_as({ reason: stageLabel(view.stage) })}
        </Badge>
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
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ol
        aria-label={m.track_stage_control()}
        className="flex flex-1 flex-wrap items-center gap-1"
      >
        {PIPELINE_STAGES.map((stage, index) => (
          <li key={stage} className="flex items-center gap-1">
            {index > 0 && (
              <span
                aria-hidden="true"
                className={cn(
                  'h-px w-3 bg-border',
                  index <= current && 'bg-primary',
                )}
              />
            )}
            <button
              type="button"
              aria-current={index === current ? 'step' : undefined}
              onClick={() => onMove(stage)}
              className={cn(
                'flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50',
                index < current && 'border-primary/30 text-primary',
                index === current &&
                  'border-primary bg-primary font-medium text-primary-foreground hover:bg-primary/90',
                index > current && 'text-muted-foreground',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'size-1.5 rounded-full',
                  index < current && 'bg-primary',
                  index === current && 'bg-primary-foreground',
                  index > current && 'border border-muted-foreground',
                )}
              />
              {stageLabel(stage)}
            </button>
          </li>
        ))}
      </ol>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>
          <IconFlag />
          {m.track_close_as()}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {CLOSED_STAGES.map((stage) => (
            <DropdownMenuItem key={stage} onClick={() => onMove(stage)}>
              {stageLabel(stage)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children ?? m.track_fact_none()}</dd>
    </div>
  );
}

function Overview({
  view,
  client,
}: {
  view: ApplicationView;
  client: ApplicationClient;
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
  return (
    <div className="grid gap-6">
      <NextSteps view={view} client={client} />
      <section className="grid gap-3">
        <h3 className="font-heading text-sm font-medium">{m.track_facts()}</h3>
        <dl className="grid grid-cols-2 gap-4 rounded-xl border p-4 sm:grid-cols-3">
          <Fact label={m.track_fact_location()}>{view.location}</Fact>
          <Fact label={m.track_fact_work_mode()}>
            {view.work_mode && workModeLabel(view.work_mode)}
          </Fact>
          <Fact label={m.track_fact_source()}>
            {view.source && sourceLabel(view.source)}
          </Fact>
          <Fact label={m.track_fact_applied()}>
            {view.applied_at && formatDate(view.applied_at)}
          </Fact>
          <Fact label={m.track_fact_deadline()}>
            {view.deadline && formatDate(`${view.deadline}T12:00:00`)}
          </Fact>
          <Fact label={m.track_fact_link()}>
            {view.posting_url && (
              <a
                href={view.posting_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
              >
                {new URL(view.posting_url).hostname}
                <IconExternalLink className="size-3.5" />
              </a>
            )}
          </Fact>
        </dl>
      </section>

      <section className="grid gap-3">
        <h3 className="font-heading text-sm font-medium">
          {m.track_compensation()}
        </h3>
        {c ? (
          <dl className="grid grid-cols-3 gap-4 rounded-xl border p-4">
            <Fact label={`${m.track_comp_posted()} · ${periodLabel(c.period)}`}>
              {posted}
            </Fact>
            <Fact label={m.track_comp_asked()}>{money(c.asked)}</Fact>
            <Fact label={m.track_comp_offer()}>{money(c.offer?.base)}</Fact>
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">
            {m.track_comp_empty()}
          </p>
        )}
      </section>

      <section className="grid gap-3">
        <h3 className="font-heading text-sm font-medium">
          {m.track_history()}
        </h3>
        <ol className="grid gap-2">
          {[...view.stage_history].reverse().map((entry, i) => (
            <li
              key={`${entry.at}-${i}`}
              className="flex items-center gap-3 text-sm"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'size-2 rounded-full bg-border',
                  i === 0 && 'bg-primary',
                )}
              />
              <span className={cn(i === 0 && 'font-medium')}>
                {stageLabel(entry.stage)}
              </span>
              <span className="ml-auto text-xs text-muted-foreground">
                {formatDate(entry.at)}
              </span>
            </li>
          ))}
        </ol>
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
