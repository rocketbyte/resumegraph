import { Suspense, useRef, useState } from 'react';
import { AnimatePresence, m as motion, useReducedMotion } from 'motion/react';
import { toast } from 'sonner';
import {
  IconArrowRight,
  IconCheck,
  IconCircleDashed,
  IconSparkles,
} from '@tabler/icons-react';
import { TemplateDocument } from '@resumekit/react';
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
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { createResumeClient, type ResumeClient } from '../../api.js';
import { m } from '../../i18n/index.js';
import { ApplicationAction } from '../applications/ApplicationAction.js';
import { useOfferedTemplates } from '../template/TemplateRail.js';
import { TEMPLATE_THUMBS } from '../template/thumbnails.js';
import { Scene } from './Scene.js';
import { ScoreDial } from './ScoreDial.js';
import { SETTLE, cascade, rise } from './motion.js';

/**
 * The finished resume, dressed (#139, #140). What the candidate came for leads:
 * how much better it now matches, in one figure that moves; the templates, in
 * one row; and the page itself. What the writer changed is one click away
 * rather than a column of prose nobody reads at this moment. Choosing a
 * template saves it as the resume's presentation — the same request the editor
 * makes — so the preview opens on what was chosen here.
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
  /* Rendered here, never stored from here: the server stamps `updated_at`
     when the choice is saved. */
  const presentation: ResumePresentation = {
    template_id: template,
    edits: [],
    updated_at: '',
  };

  function choose(next: TemplateId) {
    setTemplate(next);
    client
      .putPresentation(runId, { template_id: next, edits: [] })
      .catch(() => toast.error(m.track_action_failed()));
  }

  return (
    <Scene wide title={m.wiz_template_title()} lede={m.wiz_template_lede()}>
      <motion.div
        className="relative grid items-center gap-5 overflow-hidden rounded-2xl border bg-card p-5 shadow-[0_24px_60px_-40px_rgb(15_23_42/0.35)] md:grid-cols-[auto_minmax(0,1fr)_auto] md:p-6"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={SETTLE}
      >
        <Improvement before={matchScore} after={matchScoreAfter} />
        <div className="relative flex flex-col gap-1 max-md:items-center max-md:text-center">
          <p className="font-heading text-lg font-semibold tracking-[-0.01em]">
            {improved(matchScore, matchScoreAfter)
              ? m.wiz_score_up({
                  delta: (matchScoreAfter ?? 0) - (matchScore ?? 0),
                })
              : m.wiz_score_ready()}
          </p>
          <p className="text-sm text-(--color-text-muted)">
            {jobTitle
              ? m.wiz_score_for({ title: jobTitle })
              : m.score_note_tailored()}
          </p>
          {(result.changes.length > 0 || result.still_missing.length > 0) && (
            <Button
              variant="link"
              className="h-auto self-start p-0 max-md:self-center"
              onClick={() => setDetails(true)}
            >
              <IconSparkles />
              {m.wiz_see_changes()}
            </Button>
          )}
        </div>
        <div className="relative flex flex-col items-stretch gap-2 md:w-64">
          <Button size="lg" className="w-full" onClick={onFinish}>
            {m.wiz_open()}
            <IconArrowRight />
          </Button>
          {!guest && <ApplicationAction runId={runId} />}
          {guest && (
            <p className="text-center text-xs text-(--color-text-muted)">
              {m.wiz_guest_note()}
            </p>
          )}
        </div>
      </motion.div>

      <TemplateStrip selected={template} onSelect={choose} />

      <div className="relative overflow-hidden rounded-2xl border bg-(--color-surface-2) p-4 sm:p-8">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={template}
            initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
            transition={SETTLE}
            className="mx-auto max-w-3xl shadow-[0_30px_70px_-30px_rgb(15_23_42/0.45)]"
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

      <WhatChanged open={details} onOpenChange={setDetails} result={result} />
    </Scene>
  );
}

const improved = (before: number | null, after: number | null) =>
  before != null && after != null && after > before;

/**
 * The tailored match, poured from the original into the dial — and, when it
 * rose, a short burst of the brand's colours from the dial once it settles.
 * Professional rather than a party: one burst, small, and none for a reader
 * who asked for less motion.
 */
function Improvement({
  before,
  after,
}: {
  before: number | null;
  after: number | null;
}) {
  const dial = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const shown = after ?? before;
  const rose = improved(before, after);

  async function celebrate() {
    if (!rose || reduce || !dial.current) return;
    const box = dial.current.getBoundingClientRect();
    const { default: confetti } = await import('canvas-confetti');
    const origin = {
      x: (box.left + box.width / 2) / window.innerWidth,
      y: (box.top + box.height / 2) / window.innerHeight,
    };
    const burst = {
      origin,
      colors: ['#3d6ef0', '#7c5cf5', '#22b8e0', '#a5b8ff'],
      disableForReducedMotion: true,
      zIndex: 60,
      ticks: 160,
      scalar: 0.8,
    };
    void confetti({
      ...burst,
      particleCount: 46,
      spread: 64,
      startVelocity: 30,
    });
    void confetti({
      ...burst,
      particleCount: 24,
      spread: 110,
      startVelocity: 18,
    });
  }

  if (shown == null) return <span />;
  return (
    <div
      ref={dial}
      className="relative flex items-center gap-3 max-md:justify-center"
    >
      <ScoreDial
        from={rose ? (before ?? 0) : 0}
        to={shown}
        size={104}
        delay={0.45}
        label={after != null ? m.score_tailored() : m.score_original()}
        onSettled={() => void celebrate()}
      />
      {rose && (
        <motion.span
          className="rounded-full bg-(--color-success-weak) px-2.5 py-1 text-sm font-semibold text-(--color-success-ink) tabular-nums"
          initial={{ opacity: 0, scale: 0.6, y: 6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{
            type: 'spring',
            stiffness: 420,
            damping: 18,
            delay: 1.7,
          }}
        >
          {m.score_delta({ delta: (after ?? 0) - (before ?? 0) })}
        </motion.span>
      )}
    </div>
  );
}

/** The templates in one row: the page shape is what is being chosen. */
function TemplateStrip({
  selected,
  onSelect,
}: {
  selected: TemplateId;
  onSelect(id: TemplateId): void;
}) {
  const offered = useOfferedTemplates();
  return (
    <section aria-label={m.tpl_section()} className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">{m.tpl_select()}</h2>
      <ul className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pt-2 pb-3 [mask-image:linear-gradient(to_right,black_94%,transparent)] [scrollbar-width:thin]">
        {offered.map((template) => {
          const Thumb = TEMPLATE_THUMBS[template.id];
          const on = template.id === selected;
          return (
            <li key={template.id} className="shrink-0 snap-start">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onSelect(template.id)}
                className={cn(
                  'group relative flex w-28 flex-col items-stretch gap-1.5 rounded-xl border bg-card p-1.5 text-center transition-[border-color,box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:border-(--color-border-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring) motion-reduce:transition-none',
                  on &&
                    'border-transparent shadow-[0_0_0_2px_#3d6ef0,0_14px_30px_-16px_rgb(61_110_240/0.7)]',
                )}
              >
                <span className="block w-full overflow-hidden rounded-md border">
                  {Thumb && <Thumb />}
                </span>
                <span className="truncate text-xs font-semibold">
                  {template.name}
                </span>
                {on && (
                  <motion.span
                    layoutId="template-chosen"
                    transition={SETTLE}
                    className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-[linear-gradient(135deg,#3d6ef0,#7c5cf5)] text-white shadow"
                    aria-hidden="true"
                  >
                    <IconCheck size={12} stroke={3} />
                  </motion.span>
                )}
                {template.badge && (
                  <span className="absolute top-2.5 left-2.5 rounded-full bg-(--color-accent) px-1.5 text-[0.5625rem] font-semibold text-(--color-on-accent)">
                    {template.badge}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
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
