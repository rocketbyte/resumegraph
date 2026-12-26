import { Suspense, useEffect, useRef, useState } from 'react';
import { AnimatePresence, m as motion } from 'motion/react';
import { toast } from 'sonner';
import {
  IconArrowRight,
  IconCheck,
  IconCircleDashed,
} from '@tabler/icons-react';
import { TemplateDocument, preloadTemplate } from '@resumekit/react';
import '@resumekit/react/document.css';
import {
  asResumeObject,
  type ResumePresentation,
  type TailoredResume,
  type TemplateId,
} from '@resumegraph/core';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import {
  ExportError,
  TooManyAttemptsError,
  createResumeClient,
  type ResumeClient,
} from '../../api.js';
import { m } from '../../i18n/index.js';
import { limitReached } from '../../relativeTime.js';
import { ApplicationAction } from '../applications/ApplicationAction.js';
import { savePdfBlob } from '../template/downloadResume.js';
import { useOfferedTemplates } from '../template/TemplateRail.js';
import { PREVIEW_SIZE, TEMPLATE_PREVIEWS } from '../template/previews.js';
import { TEMPLATE_THUMBS } from '../template/thumbnails.js';
import { SceneCard, SceneLinks } from './Scene.js';
import { SETTLE, cascade, rise } from './motion.js';

/** At most this many of the writer's changes are shown on the panel. */
const SHOWN_CHANGES = 3;

/**
 * The finished resume (#152): the page in the chosen template beside a short
 * panel — that it is ready, the match before and after, a few of the changes,
 * and one way on. Changing the template saves it as the resume's presentation
 * (the same request the editor makes), so the preview and the PDF open on what
 * was chosen here.
 */
export function TemplateStep({
  runId,
  result,
  initialTemplate,
  matchScore,
  matchScoreAfter,
  jobTitle,
  guest,
  resumes,
  onFinish,
}: {
  runId: string;
  result: TailoredResume;
  initialTemplate: TemplateId;
  matchScore: number | null;
  matchScoreAfter: number | null;
  jobTitle?: string;
  guest: boolean;
  resumes?: ResumeClient;
  onFinish(): void;
}) {
  const [template, setTemplate] = useState<TemplateId>(initialTemplate);
  const [client] = useState(() => resumes ?? createResumeClient());
  const [details, setDetails] = useState(false);
  const [choosing, setChoosing] = useState(false);
  /* What the picker has selected; applied only when the candidate presses Done. */
  const [draft, setDraft] = useState<TemplateId>(initialTemplate);
  const [downloading, setDownloading] = useState(false);
  /* The last template save, so a download waits for the page it should show. */
  const saved = useRef<Promise<unknown>>(Promise.resolve());
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  /* Rendered here, never stored from here: the server stamps `updated_at`
     when the choice is saved. */
  const presentation: ResumePresentation = {
    template_id: template,
    edits: [],
    updated_at: '',
  };

  function choose(next: TemplateId) {
    setTemplate(next);
    saved.current = client
      .putPresentation(runId, { template_id: next, edits: [] })
      .catch(() => toast.error(m.track_action_failed()));
  }

  async function download() {
    setDownloading(true);
    try {
      await saved.current;
      savePdfBlob(await client.exportPdf(runId), result);
    } catch (error) {
      if (error instanceof TooManyAttemptsError) {
        toast.warning(limitReached('download', error.retryAfterS));
        return;
      }
      toast.error(
        error instanceof ExportError && error.reason === 'not_entitled'
          ? m.export_not_entitled()
          : m.wiz_download_failed(),
      );
    } finally {
      setDownloading(false);
    }
  }

  const before = matchScore;
  const after = matchScoreAfter;
  const more =
    result.changes.length > SHOWN_CHANGES || result.still_missing.length > 0;

  return (
    <div className="mx-auto grid w-full max-w-6xl items-start gap-8 pt-2 sm:pt-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="relative rounded-xl border bg-(--color-surface-2) p-4 sm:p-8 max-lg:order-2">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={template}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={SETTLE}
            className="mx-auto max-w-3xl"
          >
            {/* A template's code loads on first use; its page waits here,
                not by suspending the whole wizard. */}
            <Suspense
              fallback={
                <div className="aspect-[1/1.294] w-full animate-pulse rounded bg-white motion-reduce:animate-none" />
              }
            >
              <TemplateDocument
                resume={asResumeObject(result.resume_object)}
                presentation={presentation}
                shrinkToFit
              />
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </div>

      <SceneCard className="gap-6 p-7 lg:sticky lg:top-0">
        <div className="flex flex-col items-center gap-3 text-center">
          <motion.span
            aria-hidden="true"
            className="grid size-12 place-items-center rounded-full bg-(--color-success-weak) text-(--color-success-ink)"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 380, damping: 22 }}
          >
            <IconCheck size={24} stroke={2.5} />
          </motion.span>
          <h1
            ref={heading}
            tabIndex={-1}
            className="font-heading text-2xl font-bold tracking-[-0.02em] outline-none"
          >
            {m.wiz_ready_title()}
          </h1>
          <p className="text-[0.9375rem] text-(--color-text-muted)">
            {jobTitle
              ? m.wiz_ready_for({ title: jobTitle })
              : m.score_note_tailored()}
          </p>
        </div>

        {(before != null || after != null) && (
          <div className="flex items-center justify-between rounded-lg bg-(--color-surface-2) px-4 py-3">
            <span className="text-sm font-semibold text-(--color-text-muted)">
              {m.wiz_ready_match()}
            </span>
            <span className="flex items-center gap-2 font-heading text-xl font-bold tabular-nums">
              {before != null && after != null && after !== before ? (
                <>
                  <span
                    className="text-(--color-text-subtle)"
                    aria-label={`${m.score_original()}: ${before}`}
                  >
                    {before}
                  </span>
                  <IconArrowRight
                    size={16}
                    className="text-(--color-text-subtle)"
                    aria-hidden="true"
                  />
                  <span
                    className="text-(--color-success-ink)"
                    aria-label={`${m.score_tailored()}: ${after}`}
                  >
                    {after}
                  </span>
                </>
              ) : (
                <span>{after ?? before}</span>
              )}
            </span>
          </div>
        )}

        {result.changes.length > 0 && (
          <ul className="flex flex-col gap-2.5 text-[0.9375rem]">
            {result.changes.slice(0, SHOWN_CHANGES).map((change, i) => (
              <li key={i} className="flex gap-2.5">
                <IconCheck
                  size={18}
                  className="mt-0.5 shrink-0 text-(--color-success-ink)"
                  aria-hidden="true"
                />
                {change}
              </li>
            ))}
          </ul>
        )}
        {more && (
          <Button
            variant="link"
            className="-mt-3 h-auto self-start p-0"
            onClick={() => setDetails(true)}
          >
            {m.wiz_see_all_changes()}
          </Button>
        )}

        <div className="flex flex-col gap-4">
          <Button size="lg" className="h-11 w-full text-sm" onClick={onFinish}>
            {m.wiz_open()}
          </Button>
          <SceneLinks>
            {!guest && (
              <Button
                variant="link"
                className="h-auto p-0"
                disabled={downloading}
                onClick={() => void download()}
              >
                {m.wiz_download()}
              </Button>
            )}
            <Button
              variant="link"
              className="h-auto p-0"
              onClick={() => {
                setDraft(template);
                setChoosing(true);
              }}
            >
              {m.wiz_change_template()}
            </Button>
          </SceneLinks>
          {!guest && <ApplicationAction runId={runId} />}
          {guest && (
            <p className="text-center text-sm text-(--color-text-muted)">
              {m.wiz_guest_note()}
            </p>
          )}
        </div>
      </SceneCard>

      <Dialog open={choosing} onOpenChange={setChoosing}>
        <DialogContent
          closeLabel={m.common_close()}
          className="max-h-[88dvh] grid-rows-[auto_minmax(0,1fr)_auto] gap-5 sm:max-w-3xl"
        >
          <DialogHeader>
            <DialogTitle>{m.wiz_template_title()}</DialogTitle>
            <DialogDescription>{m.wiz_template_lede()}</DialogDescription>
          </DialogHeader>
          <DialogBody className="-mx-6 border-y bg-(--color-surface-2) px-6 py-5">
            <TemplateGrid selected={draft} onSelect={setDraft} />
          </DialogBody>
          <DialogFooter>
            <Button
              className="sm:min-w-28"
              onClick={() => {
                if (draft !== template) choose(draft);
                setChoosing(false);
              }}
            >
              {m.common_done()}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <WhatChanged open={details} onOpenChange={setDetails} result={result} />
    </div>
  );
}

/** Every template as a picture of its first page, in a grid that scrolls inside the dialog. */
function TemplateGrid({
  selected,
  onSelect,
}: {
  selected: TemplateId;
  onSelect(id: TemplateId): void;
}) {
  const offered = useOfferedTemplates();
  return (
    <ul
      aria-label={m.tpl_section()}
      className="grid grid-cols-2 gap-4 sm:grid-cols-3"
    >
      {offered.map((template) => {
        const preview = TEMPLATE_PREVIEWS[template.id];
        const Thumb = TEMPLATE_THUMBS[template.id];
        const on = template.id === selected;
        return (
          <li key={template.id}>
            <button
              type="button"
              aria-pressed={on}
              onPointerEnter={() => void preloadTemplate(template.id)}
              onFocus={() => void preloadTemplate(template.id)}
              onClick={() => onSelect(template.id)}
              className={cn(
                'group relative flex w-full flex-col items-stretch gap-2 rounded-xl border bg-card p-2 text-center transition-[border-color,box-shadow] duration-(--dur-fast) hover:border-(--color-border-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)',
                on &&
                  'border-(--color-accent) ring-2 ring-(--color-accent) hover:border-(--color-accent)',
              )}
            >
              <span className="block w-full overflow-hidden rounded-md border bg-white">
                {preview ? (
                  <img
                    src={preview}
                    alt=""
                    width={PREVIEW_SIZE.width}
                    height={PREVIEW_SIZE.height}
                    loading="lazy"
                    decoding="async"
                    className="block aspect-[8.5/11] h-auto w-full"
                  />
                ) : (
                  Thumb && <Thumb />
                )}
              </span>
              <span
                className={cn(
                  'flex items-center justify-center gap-1.5 truncate text-sm font-semibold',
                  on && 'text-(--color-accent-ink)',
                )}
              >
                {on && <IconCheck size={14} stroke={3} aria-hidden="true" />}
                {template.name}
              </span>
              {template.badge && (
                <span className="absolute top-3 left-3 rounded-full bg-(--color-accent) px-1.5 text-[0.625rem] font-semibold text-(--color-on-accent)">
                  {template.badge}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** What the writer changed and what it could not ground, when asked for. */
function WhatChanged({
  open,
  onOpenChange,
  result,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  result: TailoredResume;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={m.common_close()}
        className="max-h-[85dvh] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>{m.resume_what_changed()}</DialogTitle>
          <DialogDescription>{m.wiz_changes_lede()}</DialogDescription>
        </DialogHeader>
        <motion.ul
          className="flex flex-col gap-2.5 text-sm"
          variants={cascade(0.04, 0.05)}
          initial="hidden"
          animate="shown"
        >
          {result.changes.map((change, i) => (
            <motion.li key={i} variants={rise} className="flex gap-2.5">
              <IconCheck
                size={16}
                className="mt-0.5 shrink-0 text-(--color-success-ink)"
                aria-hidden="true"
              />
              {change}
            </motion.li>
          ))}
        </motion.ul>
        {result.still_missing.length > 0 && (
          <div className="flex flex-col gap-2 border-t pt-4">
            <h3 className="text-sm font-semibold">
              {m.resume_still_missing()}
            </h3>
            <ul className="flex flex-col gap-2 text-sm text-(--color-text-muted)">
              {result.still_missing.map((gap, i) => (
                <li key={i} className="flex gap-2.5">
                  <IconCircleDashed
                    size={16}
                    className="mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  {gap}
                </li>
              ))}
            </ul>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
