import { useEffect, useMemo, useState } from 'react';
import {
  AnimatePresence,
  animate,
  m as motion,
  useReducedMotion,
} from 'motion/react';
import {
  IconArrowRight,
  IconCircleCheck,
  IconCircleDashed,
  IconCircleHalf2,
  type Icon as TablerIcon,
} from '@tabler/icons-react';
import type { JobSummary, Question, RequirementView } from '@resumegraph/core';
import { Buddy } from '@/components/buddy/Buddy';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { m } from '../../i18n/index.js';
import { Scene } from './Scene.js';
import { SETTLE, cascade, rise } from './motion.js';

/** At most this many of the résumé's lines are laid out; the rest is implied. */
const MAX_LINES = 28;
/** How long the requirements stay together before they part into lanes. */
const SORT_AFTER_MS = 650;

type Lane = 'strong' | 'partial' | 'none';
const LANES: {
  id: Lane;
  label: () => string;
  icon: TablerIcon;
  tone: string;
}[] = [
  {
    id: 'strong',
    label: m.wiz_lane_met,
    icon: IconCircleCheck,
    tone: 'text-(--color-success-ink)',
  },
  {
    id: 'partial',
    label: m.wiz_lane_partial,
    icon: IconCircleHalf2,
    tone: 'text-(--color-warning-ink)',
  },
  {
    id: 'none',
    label: m.wiz_lane_missing,
    icon: IconCircleDashed,
    tone: 'text-(--color-text-muted)',
  },
];

/** The source résumé as lines worth showing: no blanks, headings marked. */
export function resumeLines(
  text: string | null,
): { text: string; heading: boolean }[] {
  if (!text) return [];
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, MAX_LINES)
    .map((line) => ({
      text: line,
      heading:
        line.length < 40 &&
        (line === line.toUpperCase() || /:$/.test(line)) &&
        /[A-Za-zÀ-ÿ]/.test(line),
    }));
}

/**
 * What the run found, shown as it is found (#139). While analysis runs, the
 * candidate's own résumé is laid out and read — no figure is shown that the run
 * did not produce. When it answers, the posting's requirements arrive together
 * and part into what the résumé already shows, partly shows, and does not yet
 * show; the score counts up to the report's value. The candidate moves on.
 */
export function AnalysisStep({
  analyzing,
  lines,
  requirements,
  questions,
  job,
  matchScore,
  onContinue,
}: {
  analyzing: boolean;
  lines: { text: string; heading: boolean }[];
  requirements: RequirementView[];
  questions: Question[];
  job: JobSummary | null;
  matchScore: number | null;
  onContinue(): void;
}) {
  /* A run reopened mid-interview carries no requirement list: the questions
     still say which requirements wanted proof, and how much. */
  const shown = useMemo<RequirementView[]>(
    () =>
      requirements.length > 0
        ? requirements
        : questions.map((q) => ({
            id: q.requirement_id,
            text: q.requirement,
            priority: q.priority,
            evidence: q.evidence,
          })),
    [requirements, questions],
  );

  const [sorted, setSorted] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (analyzing || shown.length === 0) return;
    const timer = setTimeout(() => setSorted(true), reduce ? 0 : SORT_AFTER_MS);
    return () => clearTimeout(timer);
  }, [analyzing, shown.length, reduce]);

  const title = analyzing
    ? m.wiz_analysis_reading()
    : job
      ? m.wiz_analysis_done_for({ title: job.title })
      : m.wiz_analysis_done();

  return (
    <Scene
      wide
      title={title}
      lede={
        analyzing
          ? undefined
          : questions.length > 0
            ? m.wiz_analysis_next({ count: questions.length })
            : m.wiz_analysis_next_none()
      }
      actions={
        <>
          <span />
          <AnimatePresence>
            {!analyzing && sorted && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={SETTLE}
              >
                <Button size="lg" onClick={onContinue}>
                  {m.wiz_continue()}
                  <IconArrowRight />
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      }
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Paper lines={lines} reading={analyzing} />

        <section
          aria-label={m.wiz_the_posting()}
          aria-busy={analyzing}
          className="flex min-h-80 flex-col gap-4 rounded-lg border bg-card p-5"
        >
          <header className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">{m.wiz_the_posting()}</h2>
            {!analyzing && matchScore != null && <Score value={matchScore} />}
          </header>

          {analyzing ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6">
              <Buddy mood="thinking" size={112} />
              <div
                className="flex w-full max-w-md flex-wrap justify-center gap-2"
                aria-hidden="true"
              >
                {[64, 96, 80, 112, 72, 88].map((w, i) => (
                  <span
                    key={i}
                    className="h-7 animate-pulse rounded-full bg-(--color-surface-2) motion-reduce:animate-none"
                    style={{ width: w, animationDelay: `${i * 120}ms` }}
                  />
                ))}
              </div>
            </div>
          ) : sorted ? (
            <div className="grid gap-3 md:grid-cols-3">
              {LANES.map((lane) => {
                const items = shown.filter((r) => r.evidence === lane.id);
                return (
                  <div
                    key={lane.id}
                    className="flex min-w-0 flex-col gap-2 rounded-md bg-(--color-surface-2) p-3"
                  >
                    <h3
                      className={cn(
                        'flex items-center gap-1.5 text-xs font-semibold',
                        lane.tone,
                      )}
                    >
                      <lane.icon size={16} aria-hidden="true" />
                      {lane.label()}
                      <span className="ms-auto text-(--color-text-muted) tabular-nums">
                        {items.length}
                      </span>
                    </h3>
                    <ul className="flex flex-col gap-1.5">
                      {items.map((r) => (
                        <Chip key={r.id} requirement={r} />
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          ) : (
            <motion.ul
              className="flex flex-wrap gap-2"
              variants={cascade(0.035)}
              initial="hidden"
              animate="shown"
            >
              {shown.map((r) => (
                <Chip key={r.id} requirement={r} pool />
              ))}
            </motion.ul>
          )}
        </section>
      </div>
    </Scene>
  );
}

/** The candidate's résumé on a sheet, its lines arriving; a band reads down it. */
function Paper({
  lines,
  reading,
}: {
  lines: { text: string; heading: boolean }[];
  reading: boolean;
}) {
  if (lines.length === 0) {
    return (
      <div className="flex min-h-80 items-center justify-center rounded-lg border bg-card p-6">
        <Buddy mood={reading ? 'working' : 'idle'} size={104} />
      </div>
    );
  }
  return (
    <section
      aria-label={m.wiz_your_resume()}
      className="relative max-h-[28rem] overflow-hidden rounded-lg border bg-card p-6 shadow-sm [mask-image:linear-gradient(to_bottom,black_80%,transparent)]"
    >
      <motion.ol
        className="flex flex-col gap-1.5 font-serif text-[0.8125rem] leading-snug"
        variants={cascade(0.03, 0.1)}
        initial="hidden"
        animate="shown"
      >
        {lines.map((line, i) => (
          <motion.li
            key={i}
            variants={rise}
            className={cn(
              'truncate text-(--color-text-muted)',
              line.heading &&
                'mt-2 font-sans text-[0.6875rem] font-semibold tracking-[0.08em] text-(--color-text) uppercase first:mt-0',
            )}
          >
            {line.text}
          </motion.li>
        ))}
      </motion.ol>
      {reading && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-24 animate-[wizard-scan_2.4s_ease-in-out_infinite] bg-gradient-to-b from-transparent via-(--color-accent-weak) to-transparent opacity-80 motion-reduce:hidden"
        />
      )}
    </section>
  );
}

/** One requirement. The same `layoutId` in the pool and in its lane, so it travels. */
function Chip({
  requirement,
  pool = false,
}: {
  requirement: RequirementView;
  pool?: boolean;
}) {
  const must = requirement.priority === 'must_have';
  return (
    <motion.li
      layoutId={`req-${requirement.id}`}
      variants={pool ? rise : undefined}
      transition={SETTLE}
      className={cn(
        'rounded-md border bg-card px-2.5 py-1.5 text-[0.8125rem] leading-snug',
        pool && 'rounded-full',
        must && 'border-(--color-border-hover)',
      )}
    >
      {must && (
        <span
          className="me-1.5 inline-block size-1.5 -translate-y-px rounded-full bg-primary align-middle"
          aria-hidden="true"
        />
      )}
      {requirement.text}
    </motion.li>
  );
}

/** The report's score, counted up from nothing once — never invented on the way. */
function Score({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      setShown(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 0.9,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [value, reduce]);
  return (
    <p
      className="flex items-baseline gap-1.5"
      aria-label={`${value}% ${m.wiz_match()}`}
    >
      <span className="font-heading text-2xl font-semibold tabular-nums">
        {shown}%
      </span>
      <span className="text-xs text-(--color-text-muted)" aria-hidden="true">
        {m.wiz_match()}
      </span>
    </p>
  );
}
