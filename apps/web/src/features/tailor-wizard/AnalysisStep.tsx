import { useEffect, useMemo, useState } from 'react';
import {
  AnimatePresence,
  animate,
  m as motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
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
import { Spinner } from '@/components/ui/spinner';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { m } from '../../i18n/index.js';
import { Liquid } from './Liquid.js';
import { Scene } from './Scene.js';
import { ScoreDial } from './ScoreDial.js';
import { Ticker } from './Ticker.js';
import { DRIFT, SETTLE, cascade, rise } from './motion.js';

/** At most this many of the resume's lines are laid out; the page clips the rest. */
const MAX_LINES = 44;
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

export type ResumeLine = {
  text: string;
  kind: 'name' | 'heading' | 'bullet' | 'text';
};

/** The source resume as lines worth showing: no blanks, each told what it is. */
export function resumeLines(text: string | null): ResumeLine[] {
  if (!text) return [];
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, MAX_LINES)
    .map((line, i) => {
      const heading =
        line.length < 40 &&
        (line === line.toUpperCase() || /:$/.test(line)) &&
        /[A-Za-zÀ-ÿ]/.test(line);
      const bullet = /^[•\-*·▪–]\s*/.test(line);
      return {
        text: bullet ? line.replace(/^[•\-*·▪–]\s*/, '') : line,
        /* A resume opens with its owner's name, often in capitals — it
           is the name, not a section. */
        kind:
          i === 0 ? 'name' : heading ? 'heading' : bullet ? 'bullet' : 'text',
      };
    });
}

/**
 * What the run found, shown as it is found (#139, #140). While analysis runs,
 * the candidate's own resume is laid out on a page and read by a scanner whose
 * light inks the very lines it passes — no figure is shown that the run did
 * not produce. When it answers, the posting's requirements arrive together and
 * part into what the resume already shows, partly shows, and does not yet
 * show; the score fills its dial. The candidate moves on.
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
  lines: ResumeLine[];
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
          ? m.wiz_analysis_reading_lede()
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
      <div className="grid gap-6 lg:h-[clamp(30rem,calc(100dvh-19rem),54rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <ResumeSheet lines={lines} reading={analyzing} />

        <section
          aria-label={m.wiz_the_posting()}
          aria-busy={analyzing}
          className="relative flex min-h-[26rem] flex-col gap-4 overflow-hidden rounded-2xl border bg-card p-5 shadow-[0_24px_60px_-40px_rgb(15_23_42/0.35)] lg:min-h-0"
        >
          <header className="relative z-10 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">{m.wiz_the_posting()}</h2>
          </header>

          {analyzing ? (
            <Reading />
          ) : (
            <>
              {matchScore != null && (
                <motion.div
                  className="flex items-center gap-4 rounded-xl bg-(--color-surface-2) p-4"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={SETTLE}
                >
                  <ScoreDial
                    to={matchScore}
                    size={76}
                    label={m.score_original()}
                  />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <p className="font-heading text-base font-semibold">
                      {m.wiz_match_today()}
                    </p>
                    <p className="text-sm text-(--color-text-muted)">
                      {questions.length > 0
                        ? m.wiz_match_room()
                        : m.wiz_match_full()}
                    </p>
                  </div>
                </motion.div>
              )}
              {sorted ? (
                <div className="grid min-h-0 flex-1 content-start items-start gap-3 md:grid-cols-3">
                  {LANES.map((lane, i) => {
                    const items = shown.filter((r) => r.evidence === lane.id);
                    return (
                      <motion.div
                        key={lane.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...SETTLE, delay: i * 0.06 }}
                        className="flex max-h-full min-h-0 min-w-0 flex-col gap-2 rounded-xl bg-(--color-surface-2) p-3"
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
                        <ul className="-me-1 flex min-h-0 flex-col gap-1.5 overflow-y-auto pe-1">
                          {items.map((r) => (
                            <Chip key={r.id} requirement={r} />
                          ))}
                        </ul>
                      </motion.div>
                    );
                  })}
                </div>
              ) : (
                <motion.ul
                  className="flex flex-wrap content-start gap-2"
                  variants={cascade(0.035)}
                  initial="hidden"
                  animate="shown"
                >
                  {shown.map((r) => (
                    <Chip key={r.id} requirement={r} pool />
                  ))}
                </motion.ul>
              )}
            </>
          )}
        </section>
      </div>
    </Scene>
  );
}

/**
 * The analysis at work: the buddy thinking inside a slow liquid orb, and a
 * line saying what is being done. The line is the honest order of the work —
 * reading, finding what the posting screens for, matching — not progress.
 */
function Reading() {
  const reduce = useReducedMotion();
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-7 py-4">
      <div className="relative grid place-items-center">
        <motion.div
          className="size-[min(19rem,52vw)] rounded-full [mask-image:radial-gradient(closest-side,black_62%,transparent)]"
          animate={reduce ? undefined : { scale: [1, 1.05, 1] }}
          transition={{ duration: 4.2, ease: DRIFT, repeat: Infinity }}
        >
          <Liquid tone="vivid" speed={0.55} className="size-full" />
        </motion.div>
        <Buddy mood="thinking" size={156} className="absolute" />
      </div>
      <Ticker
        lines={[
          m.wiz_reading_1(),
          m.wiz_reading_2(),
          m.wiz_reading_3(),
          m.wiz_reading_4(),
        ]}
        className="text-base font-medium text-(--color-text)"
      />
      <div
        className="flex w-full max-w-md flex-wrap justify-center gap-2"
        aria-hidden="true"
      >
        {[64, 96, 80, 112, 72, 88, 104].map((w, i) => (
          <span
            key={i}
            className="h-7 animate-pulse rounded-full bg-(--color-surface-2) motion-reduce:animate-none"
            style={{ width: w, animationDelay: `${i * 140}ms` }}
          />
        ))}
      </div>
    </div>
  );
}

/** The resume's lines, set like a page. Drawn twice: in ink, and in the scanner's light. */
function Lines({ lines, lit = false }: { lines: ResumeLine[]; lit?: boolean }) {
  return (
    <motion.ol
      className={cn(
        'flex flex-col gap-1.5 font-serif text-[0.8125rem] leading-snug',
        lit
          ? 'text-[#2f5ee0] [text-shadow:0_0_14px_rgb(61_110_240/0.35)]'
          : 'text-[#4b5563]',
      )}
      variants={cascade(0.025, 0.05)}
      initial="hidden"
      animate="shown"
    >
      {lines.map((line, i) => (
        <motion.li
          key={i}
          variants={rise}
          className={cn(
            'line-clamp-2',
            line.kind === 'name' &&
              cn(
                'mb-1 font-heading text-xl font-semibold tracking-[-0.01em]',
                !lit && 'text-[#111827]',
              ),
            line.kind === 'heading' &&
              cn(
                'mt-3 border-b border-current/15 pb-1 font-sans text-[0.6875rem] font-semibold tracking-[0.1em] uppercase',
                !lit && 'text-[#111827]',
              ),
            line.kind === 'bullet' &&
              "relative ps-4 before:absolute before:start-1 before:content-['•']",
          )}
        >
          {line.text}
        </motion.li>
      ))}
    </motion.ol>
  );
}

/**
 * The candidate's resume on a page, read by a scanner. The beam and the band
 * of light it casts share one motion value, so the lines it passes over are
 * exactly the lines that light up — in step at any speed, on any screen.
 */
function ResumeSheet({
  lines,
  reading,
}: {
  lines: ResumeLine[];
  reading: boolean;
}) {
  const reduce = useReducedMotion();
  const progress = useMotionValue(0);
  useEffect(() => {
    if (!reading || reduce) return;
    const controls = animate(progress, [0, 1], {
      duration: 3.6,
      ease: DRIFT,
      repeat: Infinity,
      repeatType: 'mirror',
    });
    return () => controls.stop();
  }, [reading, reduce, progress]);
  const beam = useTransform(progress, (v) => `${4 + v * 92}%`);
  const band = useTransform(progress, (v) => {
    const at = 4 + v * 92;
    return `inset(${Math.max(0, at - 6)}% 0 ${Math.max(0, 100 - at - 6)}% 0)`;
  });

  if (lines.length === 0) {
    return (
      <div className="flex min-h-80 items-center justify-center rounded-2xl border bg-card p-6">
        {reading && <Spinner className="size-6 text-(--color-text-subtle)" />}
      </div>
    );
  }
  return (
    <section
      aria-label={m.wiz_your_resume()}
      className="relative min-h-[26rem] overflow-hidden rounded-2xl bg-white shadow-[0_30px_80px_-40px_rgb(15_23_42/0.45)] ring-1 ring-black/5 lg:min-h-0"
    >
      <div className="h-full px-9 py-8 [mask-image:linear-gradient(to_bottom,black_82%,transparent)] max-sm:px-6">
        <Lines lines={lines} />
      </div>
      {reading && !reduce && (
        <>
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 px-9 py-8 [mask-image:linear-gradient(to_bottom,black_82%,transparent)] max-sm:px-6"
            style={{ clipPath: band }}
          >
            <Lines lines={lines} lit />
          </motion.div>
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 h-28 -translate-y-1/2"
            style={{ top: beam }}
          >
            <span className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent,rgb(124_92_245/0.10)_45%,rgb(61_110_240/0.14)_50%,rgb(34_184_224/0.08)_58%,transparent)]" />
            <span className="absolute inset-x-6 top-1/2 h-[2px] rounded-full bg-[linear-gradient(to_right,transparent,#3d6ef0_20%,#7c5cf5_50%,#22b8e0_80%,transparent)] shadow-[0_0_18px_3px_rgb(61_110_240/0.45)]" />
          </motion.div>
        </>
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
        'rounded-lg border bg-card px-2.5 py-1.5 text-[0.8125rem] leading-snug',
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
