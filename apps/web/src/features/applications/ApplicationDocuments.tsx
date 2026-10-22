import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  IconAlertTriangle,
  IconFileText,
  IconLink,
  IconLinkOff,
  IconMail,
  IconSearch,
  IconSend,
  IconSparkles,
} from '@tabler/icons-react';
import type {
  ApplicationView,
  CoverLetterSummary,
  DocumentKind,
  RunSummary,
} from '@resumegraph/core';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { documentDate, titleOf } from '../../documentTitle.js';
import { letterTitle } from '../cover/CoverLetterItem.js';
import { m } from '../../i18n/index.js';
import type { ApplicationLibrary, LibraryState } from './useLibrary.js';

export interface DocumentsTabProps {
  view: ApplicationView;
  library: ApplicationLibrary;
  state: LibraryState;
  onRetry: () => void;
  onLink: (kind: DocumentKind, id: string) => Promise<void>;
  onUnlink: (kind: DocumentKind, id: string) => Promise<void>;
  onRecordSent: () => void;
  onClearSent: () => Promise<void>;
}

const resumePath = (id: string) => `/resumes/${encodeURIComponent(id)}`;
const letterPath = (id: string) =>
  `/cover-letters?letter=${encodeURIComponent(id)}`;

/**
 * The resumes and letters written for this job, and what was actually sent.
 * Documents stay in the library; the application only points at them.
 */
export function DocumentsTab({
  view,
  library,
  state,
  onRetry,
  onLink,
  onUnlink,
  onRecordSent,
  onClearSent,
}: DocumentsTabProps) {
  if (state.status === 'failed') {
    return (
      <div className="grid justify-items-start gap-3">
        <p className="text-sm text-muted-foreground">{m.track_load_failed()}</p>
        <Button variant="outline" size="sm" onClick={onRetry}>
          {m.track_retry()}
        </Button>
      </div>
    );
  }
  if (state.status !== 'ready') {
    return (
      <div className="grid gap-3" aria-busy="true">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  const runs = new Map(state.runs.map((r) => [r.run_id, r]));
  const letters = new Map(state.letters.map((l) => [l.id, l]));
  const linked = view.documents;
  const resumes = linked.filter((d) => d.kind === 'resume');
  const coverLetters = linked.filter((d) => d.kind === 'cover_letter');

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-2">
        {!view.submission && (
          <Button size="sm" onClick={onRecordSent}>
            <IconSend />
            {m.track_sent_record()}
          </Button>
        )}
        <LinkPicker
          view={view}
          runs={state.runs}
          letters={state.letters}
          onLink={onLink}
        />
      </div>

      {view.submission && (
        <Sent
          view={view}
          library={library}
          run={runs.get(view.submission.run_id)}
          letter={
            view.submission.cover_letter_id
              ? letters.get(view.submission.cover_letter_id)
              : undefined
          }
          onChange={onRecordSent}
          onClear={onClearSent}
        />
      )}

      <Section title={m.track_docs_resumes()}>
        {resumes.length === 0 ? (
          <div className="grid justify-items-start gap-3 rounded-xl border border-dashed p-4">
            <p className="text-sm text-muted-foreground">
              {m.track_docs_no_resume()}
            </p>
            <Link
              to={`/resumes/new?application=${encodeURIComponent(view.id)}`}
              className={buttonVariants({ size: 'sm' })}
            >
              <IconSparkles />
              {m.track_docs_tailor()}
            </Link>
          </div>
        ) : (
          resumes.map((doc) => {
            const run = runs.get(doc.id);
            return (
              <DocumentLine
                key={doc.id}
                kind="resume"
                title={run ? titleOf(run) : undefined}
                to={resumePath(doc.id)}
                linkedAt={doc.linked_at}
                extra={
                  run?.match_score_after != null && (
                    <Badge variant="secondary">
                      {m.score_match({ score: run.match_score_after })}
                    </Badge>
                  )
                }
                onUnlink={() => onUnlink('resume', doc.id)}
              />
            );
          })
        )}
      </Section>

      <Section title={m.track_docs_letters()}>
        {coverLetters.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {m.track_docs_no_letter()}
          </p>
        ) : (
          coverLetters.map((doc) => {
            const letter = letters.get(doc.id);
            return (
              <DocumentLine
                key={doc.id}
                kind="cover_letter"
                title={letter ? letterTitle(letter) : undefined}
                to={letterPath(doc.id)}
                linkedAt={doc.linked_at}
                onUnlink={() => onUnlink('cover_letter', doc.id)}
              />
            );
          })
        )}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-2">
      <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {title}
      </h3>
      {children}
    </section>
  );
}

function KindGlyph({ kind }: { kind: DocumentKind }) {
  const Glyph = kind === 'resume' ? IconFileText : IconMail;
  return (
    <span
      aria-hidden="true"
      className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground"
    >
      <Glyph className="size-4.5" />
    </span>
  );
}

/** One linked document; a deleted one says so and can still be unlinked. */
function DocumentLine({
  kind,
  title,
  to,
  linkedAt,
  extra,
  onUnlink,
}: {
  kind: DocumentKind;
  /** Undefined when the document is no longer in the library. */
  title: string | undefined;
  to: string;
  linkedAt: string;
  extra?: ReactNode;
  onUnlink: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex items-center gap-3 rounded-xl border p-3">
      <KindGlyph kind={kind} />
      <div className="grid min-w-0 flex-1 gap-0.5">
        {title ? (
          <Link
            to={to}
            className="truncate text-sm font-medium underline-offset-4 hover:underline"
          >
            {title}
          </Link>
        ) : (
          <span className="text-sm text-muted-foreground italic">
            {m.track_docs_deleted()}
          </span>
        )}
        <span className="text-xs text-muted-foreground">
          {m.track_docs_linked({ date: documentDate(linkedAt) })}
        </span>
      </div>
      {extra}
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={busy}
        aria-label={m.track_docs_unlink({ title: title ?? '' })}
        onClick={() => {
          setBusy(true);
          void onUnlink().finally(() => setBusy(false));
        }}
      >
        <IconLinkOff />
      </Button>
    </div>
  );
}

/** What was sent: the documents by name, and whether either moved since. */
function Sent({
  view,
  library,
  run,
  letter,
  onChange,
  onClear,
}: {
  view: ApplicationView;
  library: ApplicationLibrary;
  run: RunSummary | undefined;
  letter: CoverLetterSummary | undefined;
  onChange: () => void;
  onClear: () => Promise<void>;
}) {
  const submission = view.submission;
  const [edited, setEdited] = useState(false);
  const runId = submission?.run_id;
  const recordedAt = submission?.recorded_at;

  useEffect(() => {
    if (!runId || !recordedAt || !run) return;
    let alive = true;
    library
      .getRun(runId)
      .then(
        (full) =>
          alive &&
          setEdited(
            Boolean(full.updated_at) &&
              Date.parse(full.updated_at as string) > Date.parse(recordedAt),
          ),
      )
      .catch(() => alive && setEdited(false));
    return () => {
      alive = false;
    };
  }, [library, runId, recordedAt, run]);

  if (!submission) return null;
  return (
    <section className="grid gap-3 rounded-xl border bg-muted/40 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <IconSend className="size-4 text-primary" aria-hidden="true" />
        <h3 className="text-sm font-medium">
          {m.track_sent_on({ date: documentDate(submission.at) })}
        </h3>
        <div className="ml-auto flex gap-1">
          <Button variant="ghost" size="sm" onClick={onChange}>
            {m.track_sent_change()}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => void onClear()}>
            {m.track_sent_clear()}
          </Button>
        </div>
      </div>
      <ul className="grid gap-2 text-sm">
        <li className="flex flex-wrap items-center gap-2">
          <IconFileText
            className="size-4 text-muted-foreground"
            aria-hidden="true"
          />
          {run ? (
            <Link
              to={resumePath(submission.run_id)}
              className="font-medium underline-offset-4 hover:underline"
            >
              {titleOf(run)}
            </Link>
          ) : (
            <span className="text-muted-foreground italic">
              {m.track_docs_deleted()}
            </span>
          )}
          {edited && (
            <Badge variant="outline" className="gap-1">
              <IconAlertTriangle aria-hidden="true" />
              {m.track_sent_edited()}
            </Badge>
          )}
        </li>
        {submission.cover_letter_id && (
          <li className="flex items-center gap-2">
            <IconMail
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            {letter ? (
              <Link
                to={letterPath(submission.cover_letter_id)}
                className="font-medium underline-offset-4 hover:underline"
              >
                {letterTitle(letter)}
              </Link>
            ) : (
              <span className="text-muted-foreground italic">
                {m.track_docs_deleted()}
              </span>
            )}
          </li>
        )}
      </ul>
    </section>
  );
}

/** The library's documents not yet linked here, searchable. */
function LinkPicker({
  view,
  runs,
  letters,
  onLink,
}: {
  view: ApplicationView;
  runs: readonly RunSummary[];
  letters: readonly CoverLetterSummary[];
  onLink: (kind: DocumentKind, id: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const held = useMemo(
    () => new Set(view.documents.map((d) => `${d.kind}:${d.id}`)),
    [view.documents],
  );
  const q = query.trim().toLowerCase();
  const candidates = [
    ...runs
      .filter((r) => !r.archived_at && !held.has(`resume:${r.run_id}`))
      .map((r) => ({
        kind: 'resume' as const,
        id: r.run_id,
        title: titleOf(r),
        date: r.created_at,
      })),
    ...letters
      .filter((l) => !l.archived_at && !held.has(`cover_letter:${l.id}`))
      .map((l) => ({
        kind: 'cover_letter' as const,
        id: l.id,
        title: letterTitle(l),
        date: l.created_at,
      })),
  ].filter((c) => !q || c.title.toLowerCase().includes(q));

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery('');
      }}
    >
      <PopoverTrigger render={<Button variant="outline" size="sm" />}>
        <IconLink />
        {m.track_docs_link()}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 gap-2 p-2">
        <div className="relative">
          <IconSearch
            aria-hidden="true"
            className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            value={query}
            autoFocus
            aria-label={m.track_docs_search()}
            placeholder={m.track_docs_search()}
            className="pl-8"
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <ul className="grid max-h-72 gap-0.5 overflow-y-auto">
          {candidates.length === 0 && (
            <li className="px-2 py-6 text-center text-sm text-muted-foreground">
              {m.track_docs_none_to_link()}
            </li>
          )}
          {candidates.map((c) => (
            <li key={`${c.kind}:${c.id}`}>
              <button
                type="button"
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:bg-muted',
                )}
                onClick={() => {
                  setOpen(false);
                  void onLink(c.kind, c.id);
                }}
              >
                {c.kind === 'resume' ? (
                  <IconFileText
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                ) : (
                  <IconMail
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                )}
                <span className="min-w-0 flex-1 truncate">{c.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {documentDate(c.date)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
