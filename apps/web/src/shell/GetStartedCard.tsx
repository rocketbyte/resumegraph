import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { track } from '../analytics.js';
import {
  IconCheck,
  IconChevronDown,
  IconCircle,
  IconCircleCheckFilled,
  IconX,
} from '@tabler/icons-react';
import type {
  GetStartedStepId,
  GetStartedView,
  UserProfile,
} from '@resumegraph/core';
import type { GetStartedClient } from '../api/get-started.js';
import { m } from '../i18n/index.js';

/* The card's ground: a light tint of the brand's blue, hidden on the icon rail. */
const CARD =
  'mx-0.5 mb-3 rounded-(--radius-lg) border border-(--color-border) bg-(--color-surface) p-3 group-data-[collapsible=icon]:hidden motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300';

/* Each step's words and where it is done. */
const STEPS: Record<GetStartedStepId, { label: () => string; to: string }> = {
  profile: { label: m.gs_step_profile, to: '/global-resume' },
  resume: { label: m.gs_step_resume, to: '/resumes/new' },
  application: { label: m.gs_step_application, to: '/applications/new' },
  assessment: { label: m.gs_step_assessment, to: '/assessments' },
};

export interface GetStartedCardProps {
  client: GetStartedClient;
  /** The account's profile; null while it loads. */
  profile: UserProfile | null;
  /** A step was chosen, so a phone's drawer can close. */
  onNavigate?: () => void;
}

/**
 * The Get started checklist (#170), in the rail's empty space above Referral.
 *
 * The server decides each step from the record that proves it, so a tick is
 * always true; this card only draws what it says. It asks again when the
 * window regains focus, the moment a step done elsewhere is likely. Closed for
 * good once every step is done or the owner closes it: a profile that records
 * that makes no request at all. Hidden on the icon rail.
 */
export function GetStartedCard({
  client,
  profile,
  onNavigate,
}: GetStartedCardProps) {
  const [view, setView] = useState<GetStartedView | null>(null);
  const [generation, setGeneration] = useState(0);
  const [expanded, setExpanded] = useState(false);
  /* Re-read on every screen change: a resume made in the editor ticks its
     step when the person comes back, not only when the window refocuses. */
  const { pathname } = useLocation();
  // Steps done at the last read: one that turns done since then is animated.
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const headingId = useId();
  const closedOnProfile = Boolean(profile?.get_started_closed_at);
  const ready = profile !== null && !closedOnProfile;

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    client
      .get()
      .then((next) => {
        if (!alive) return;
        if (!next.closed) {
          const now = new Set(
            next.steps.filter((step) => step.done).map((step) => step.id),
          );
          const before = seen.current;
          setFresh(
            before
              ? new Set([...now].filter((id) => !before.has(id)))
              : new Set(),
          );
          seen.current = now;
        }
        if (next.closed && next.completed) track('get-started-completed');
        setView(next);
      })
      // A failed read shows nothing rather than a guess.
      .catch(() => alive && setView(null));
    return () => {
      alive = false;
    };
  }, [client, ready, generation, pathname]);

  useEffect(() => {
    if (!ready) return;
    const onFocus = () => setGeneration((g) => g + 1);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [ready]);

  // The finishing moment says so for a few seconds, then gives the space back.
  const celebrating = view?.closed === true && view.completed === true;
  useEffect(() => {
    if (!celebrating) return;
    const timer = window.setTimeout(() => setView({ closed: true }), 6000);
    return () => window.clearTimeout(timer);
  }, [celebrating]);

  const close = useCallback(() => {
    const previous = view;
    setView({ closed: true });
    // Finished is already counted; this counts closing with steps still open.
    if (previous && !previous.closed) track('get-started-closed');
    client.close().catch(() => {
      setView(previous);
      toast.error(m.gs_close_failed());
    });
  }, [client, view]);

  if (!ready || !view) return null;
  if (celebrating) {
    return (
      <section
        aria-labelledby={headingId}
        className={`${CARD} flex items-center gap-3`}
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-(--color-brand) text-(--color-on-brand) motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-500">
          <IconCheck className="size-5" stroke={2.5} aria-hidden="true" />
        </span>
        <div className="min-w-0" role="status">
          <h2
            id={headingId}
            className="m-0 text-sm font-semibold text-(--color-text)"
          >
            {m.gs_all_set()}
          </h2>
          <p className="m-0 mt-0.5 text-xs text-(--color-text-muted)">
            {m.gs_all_set_body()}
          </p>
        </div>
      </section>
    );
  }
  if (view.closed) return null;

  const done = view.steps.filter((step) => step.done).length;
  const total = view.steps.length;
  const next = view.steps.find((step) => !step.done)?.id;
  const progress = m.gs_progress({ done, total });

  return (
    <section aria-labelledby={headingId} className={CARD}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2
            id={headingId}
            className="m-0 text-sm font-semibold text-(--color-text)"
          >
            {m.gs_title()}
          </h2>
          <p className="m-0 mt-0.5 text-xs text-(--color-text-muted)">
            {progress}
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label={m.gs_close()}
          title={m.gs_close()}
          className="-me-1 -mt-1 grid size-7 shrink-0 cursor-pointer place-items-center rounded-(--radius-sm) text-(--color-text-subtle) hover:bg-[color-mix(in_oklab,var(--color-brand)_10%,transparent)] hover:text-(--color-text) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)"
        >
          <IconX className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div
        role="meter"
        aria-label={progress}
        aria-valuenow={done}
        aria-valuemin={0}
        aria-valuemax={total}
        className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-(--color-surface-2)"
      >
        <span
          className="block h-full rounded-full bg-(--color-brand) transition-[width] duration-500 ease-(--ease-out) motion-reduce:transition-none"
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>

      <ol className="m-0 mt-2 grid list-none grid-cols-[minmax(0,1fr)] gap-0.5 p-0">
        {view.steps.map((step) => {
          const { label, to } = STEPS[step.id];
          if (step.done) {
            return (
              <li
                key={step.id}
                hidden={!expanded}
                className="flex min-w-0 items-start gap-2 px-1.5 py-1.5 text-[0.8125rem] text-(--color-text-subtle)"
              >
                <IconCircleCheckFilled
                  className={
                    fresh.has(step.id)
                      ? 'mt-px size-4 shrink-0 text-(--color-brand) motion-safe:animate-in motion-safe:zoom-in-0 motion-safe:duration-500'
                      : 'mt-px size-4 shrink-0 text-(--color-brand)'
                  }
                  aria-hidden="true"
                />
                <span className="min-w-0 leading-snug line-through decoration-(--color-text-subtle)/50">
                  <span className="sr-only">{m.gs_done()} </span>
                  {label()}
                </span>
              </li>
            );
          }
          const isNext = step.id === next;
          return (
            <li key={step.id} hidden={!expanded && !isNext}>
              <Link
                to={to}
                onClick={onNavigate}
                className={
                  isNext
                    ? 'my-0.5 flex min-w-0 items-start gap-2 rounded-(--radius-md) bg-(--color-brand-weak) px-2 py-2 text-[0.8125rem] font-semibold text-(--color-accent-ink) no-underline transition-colors duration-(--dur-fast) hover:bg-[color-mix(in_oklab,var(--color-brand)_16%,transparent)] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)'
                    : 'flex min-w-0 items-start gap-2 rounded-(--radius-sm) px-1.5 py-1.5 text-[0.8125rem] font-medium text-(--color-text) no-underline hover:bg-[color-mix(in_oklab,var(--color-brand)_8%,transparent)] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)'
                }
              >
                <IconCircle
                  className={
                    isNext
                      ? 'mt-px size-4 shrink-0 text-(--color-brand)'
                      : 'mt-px size-4 shrink-0 text-(--color-text-subtle)'
                  }
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 leading-snug text-balance">
                  {isNext && <span className="sr-only">{m.gs_next()}: </span>}
                  {label()}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((open) => !open)}
        className="mt-1 flex cursor-pointer items-center gap-1 rounded-(--radius-sm) px-1.5 py-1 text-xs font-medium text-(--color-text-muted) hover:text-(--color-text) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)"
      >
        {expanded ? m.gs_show_less() : m.gs_show_all()}
        <IconChevronDown
          className={expanded ? 'size-3.5 rotate-180' : 'size-3.5'}
          aria-hidden="true"
        />
      </button>
    </section>
  );
}
