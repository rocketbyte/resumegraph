import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, m as motion, useReducedMotion } from 'motion/react';
import { IconCheck } from '@tabler/icons-react';
import type { TailoredResume } from '@resumegraph/core';
import { Buddy } from '@/components/buddy/Buddy';
import { cn } from '@/lib/utils';
import { m } from '../../i18n/index.js';
import { Liquid } from './Liquid.js';
import { Scene } from './Scene.js';
import { DRIFT, SETTLE } from './motion.js';
import {
  EMPTY_STREAMED,
  firstParts,
  partsOf,
  streamedResume,
  type StreamedResume,
} from './streamedResume.js';

/**
 * The stream read at most once a frame: deltas arrive far faster than the eye
 * and each re-parse reads the whole text so far, so the newest text wins and
 * the frames in between are skipped.
 */
function useStreamed(text: string): StreamedResume {
  const [resume, setResume] = useState(EMPTY_STREAMED);
  const latest = useRef(text);
  latest.current = text;
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      setResume((previous) => streamedResume(latest.current, previous)),
    );
    return () => cancelAnimationFrame(frame);
  }, [text]);
  return resume;
}

/** One part every this many milliseconds, when the result is assembled in view. */
const PART_MS = 90;
/** The finished résumé holds this long before the wizard moves on. */
const HOLD_MS = 900;

/**
 * The finished résumé, put together in view. When the stream carried its parts
 * they are already on screen and the rest arrive; when it did not (the writer
 * answers in one piece), every part arrives from the result, in reading order.
 * Then a beat to see it whole, and on.
 */
function useAssembly(
  streamed: StreamedResume,
  result: TailoredResume | undefined,
  onAssembled: (() => void) | undefined,
): StreamedResume {
  const reduce = useReducedMotion();
  const whole = result
    ? streamedResume(JSON.stringify(result), EMPTY_STREAMED)
    : null;
  const total = whole ? partsOf(whole) : 0;
  const [shown, setShown] = useState<number | null>(null);
  const from = partsOf(streamed);

  useEffect(() => {
    if (!result) return;
    if (reduce) {
      setShown(total);
      const done = setTimeout(() => onAssembled?.(), HOLD_MS);
      return () => clearTimeout(done);
    }
    let n = from;
    setShown(n);
    const tick = setInterval(() => {
      n += 1;
      setShown(n);
      if (n >= total) {
        clearInterval(tick);
        setTimeout(() => onAssembled?.(), HOLD_MS);
      }
    }, PART_MS);
    return () => clearInterval(tick);
    // Once per result: the assembly must not restart as parts are counted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  return whole && shown !== null ? firstParts(whole, shown) : streamed;
}

/** A part of the résumé arriving: it rises into place the moment it is readable. */
function Arrive({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 12, filter: 'blur(3px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={SETTLE}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <h3 className="mb-1.5 border-b border-[#e5e7eb] pb-1 font-sans text-[0.625rem] font-semibold tracking-[0.12em] text-[#374151] uppercase">
    {children}
  </h3>
);

/**
 * When each of the writer's phases is shown as under way. The writer works in
 * this order (its prompt says so) but reports none of it, so these are paced
 * for a typical run, and the last waits for the result however long it takes.
 */
const PHASE_AT_MS = [0, 7000, 18000, 32000, 48000];

/**
 * The tailored résumé, written in view (#139, #140). A whole page, the size
 * the screen allows, on a slow liquid halo. Until the writer's words arrive the
 * page drafts itself in a résumé's shape while the posting's own keywords drift
 * in and dissolve into it, and a short list says what the writer is doing.
 * When the words arrive they are set on the same page, part by part.
 */
export function BuildingStep({
  progress,
  result,
  keywords = [],
  jobTitle,
  onAssembled,
}: {
  progress: string;
  /** The writer's result, once it has arrived: assembled here before moving on. */
  result?: TailoredResume;
  /** The posting's keywords — what the writer is working in. */
  keywords?: string[];
  jobTitle?: string;
  onAssembled?(): void;
}) {
  const streamed = useStreamed(progress);
  const resume = useAssembly(streamed, result, onAssembled);
  const parts = partsOf(resume);
  const writing = parts === 0;

  const phases = [
    jobTitle ? m.wiz_write_1_for({ title: jobTitle }) : m.wiz_write_1(),
    m.wiz_write_2(),
    m.wiz_write_3(),
    m.wiz_write_4(),
    m.wiz_write_5(),
  ];
  const phase = usePhase(result ? phases.length : null);

  return (
    <Scene wide title={m.wiz_building_title()} lede={m.wiz_building_lede()}>
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_var(--page-w)_minmax(0,1fr)] [--page-w:min(46rem,max(24rem,calc((100dvh-16rem)/1.294)))]">
        <Weaving keywords={keywords} active={writing} />

        <div className="relative mx-auto w-full max-w-(--page-w)">
          <Liquid
            tone="vivid"
            speed={0.45}
            className="absolute -inset-5 rounded-[2.5rem] opacity-55 blur-2xl"
          />
          <article
            aria-label={m.resume_label()}
            aria-busy={!result}
            className="relative aspect-[1/1.294] w-full overflow-hidden rounded-md bg-white px-[7%] py-[6%] text-[#1f2328] shadow-[0_40px_90px_-40px_rgb(15_23_42/0.55)] ring-1 ring-black/5"
          >
            <AnimatePresence mode="wait" initial={false}>
              {writing ? (
                <motion.div
                  key="draft"
                  exit={{ opacity: 0, filter: 'blur(6px)' }}
                  transition={{ duration: 0.35 }}
                  className="h-full"
                >
                  <Draft />
                </motion.div>
              ) : (
                <motion.div
                  key="written"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full [mask-image:linear-gradient(to_bottom,black_88%,transparent)]"
                >
                  <Written resume={resume} />
                </motion.div>
              )}
            </AnimatePresence>
          </article>
        </div>

        <aside
          className="flex flex-col items-center gap-5 lg:items-start"
          aria-live="polite"
        >
          <Buddy mood={result ? 'celebrate' : 'hustle'} size={120} />
          <ol className="flex w-full max-w-xs flex-col gap-2.5">
            {phases.map((label, i) => (
              <Phase
                key={i}
                label={label}
                state={i < phase ? 'done' : i === phase ? 'now' : 'next'}
              />
            ))}
          </ol>
          <p className="max-w-xs text-sm text-(--color-text-muted) max-lg:text-center">
            {m.wiz_write_wait()}
          </p>
        </aside>
      </div>
    </Scene>
  );
}

/** Which phase is under way: paced by time, finished by the result. */
function usePhase(finished: number | null): number {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const timers = PHASE_AT_MS.slice(1).map((at, i) =>
      setTimeout(() => setPhase((p) => Math.max(p, i + 1)), at),
    );
    return () => timers.forEach(clearTimeout);
  }, []);
  return finished ?? phase;
}

function Phase({
  label,
  state,
}: {
  label: string;
  state: 'done' | 'now' | 'next';
}) {
  return (
    <li
      className={cn(
        'flex items-center gap-3 text-sm transition-colors duration-500',
        state === 'next' && 'text-(--color-text-subtle)',
        state === 'now' && 'font-medium text-(--color-text)',
        state === 'done' && 'text-(--color-text-muted)',
      )}
    >
      <span className="relative grid size-5 shrink-0 place-items-center">
        <AnimatePresence mode="wait" initial={false}>
          {state === 'done' ? (
            <motion.span
              key="done"
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 22 }}
              className="grid size-5 place-items-center rounded-full bg-[linear-gradient(135deg,#3d6ef0,#7c5cf5)] text-white"
            >
              <IconCheck size={12} stroke={3} />
            </motion.span>
          ) : state === 'now' ? (
            <motion.span
              key="now"
              className="size-5 rounded-full border-2 border-[#7c5cf5]/25 border-t-[#7c5cf5] motion-safe:animate-spin"
            />
          ) : (
            <span
              key="next"
              className="size-2 rounded-full bg-(--color-surface-4)"
            />
          )}
        </AnimatePresence>
      </span>
      {label}
    </li>
  );
}

/**
 * The posting's keywords drifting in towards the page, one after another, and
 * dissolving into it — what the writer is working in, shown as it works.
 */
function Weaving({
  keywords,
  active,
}: {
  keywords: string[];
  active: boolean;
}) {
  const reduce = useReducedMotion();
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!active || reduce || keywords.length === 0) return;
    const timer = setInterval(() => setAt((i) => i + 1), 1700);
    return () => clearInterval(timer);
  }, [active, reduce, keywords.length]);

  if (keywords.length === 0) return <span className="max-lg:hidden" />;
  const visible = [0, 1, 2].slice(0, keywords.length).map((k) => {
    const n = at + k;
    return { n, word: keywords[n % keywords.length] };
  });

  return (
    <div
      className="flex flex-col items-center gap-3 lg:items-end max-lg:hidden"
      aria-hidden="true"
    >
      <p className="text-xs font-semibold tracking-[0.1em] text-(--color-text-subtle) uppercase">
        {m.wiz_weaving()}
      </p>
      <div className="relative h-56 w-56">
        <AnimatePresence initial={false}>
          {active &&
            visible.map(({ n, word }, k) => (
              <motion.span
                key={n}
                className="absolute end-0 rounded-full border border-[#7c5cf5]/25 bg-card px-3 py-1.5 text-sm font-medium whitespace-nowrap text-[#4b3ab8] shadow-[0_10px_24px_-14px_rgb(124_92_245/0.7)] dark:text-[#c4b5fd]"
                style={{ top: `${16 + k * 32}%` }}
                initial={{ opacity: 0, x: -60, scale: 0.9 }}
                animate={{ opacity: k === 2 ? 0.45 : 1, x: k * 14, scale: 1 }}
                exit={{ opacity: 0, x: 90, scale: 0.6, filter: 'blur(4px)' }}
                transition={{ duration: 1.1, ease: DRIFT }}
              >
                {word}
              </motion.span>
            ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Line widths for one drafted section, as a share of the page's measure. */
const DRAFT: { heading: number; lines: number[] }[] = [
  { heading: 34, lines: [96, 92, 64] },
  { heading: 40, lines: [58, 94, 88, 97, 72, 90, 52] },
  { heading: 30, lines: [62, 95, 84, 91, 46] },
  { heading: 26, lines: [88, 70] },
];

/**
 * The page drafting itself while the writer works: the name, the contact line,
 * then each section's heading and lines, inked left to right with a bright
 * nib at the tip. Once full it lifts away and starts a fresh draft — it never
 * pretends to be the résumé, only to be the writing of one.
 */
function Draft() {
  const reduce = useReducedMotion();
  const [round, setRound] = useState(0);
  const total = 2 + DRAFT.reduce((n, s) => n + 1 + s.lines.length, 0);
  const STEP = 0.32;

  useEffect(() => {
    if (reduce) return;
    const timer = setTimeout(
      () => setRound((r) => r + 1),
      (total * STEP + 2.6) * 1000,
    );
    return () => clearTimeout(timer);
  }, [round, reduce, total]);

  let i = 0;
  const next = () => (reduce ? 0 : STEP * i++);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={round}
        className="flex h-full flex-col"
        exit={{ opacity: 0, y: -12, filter: 'blur(4px)' }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex flex-col items-center gap-2.5">
          <Stroke width={48} height="h-6" delay={next()} strong />
          <Stroke width={70} height="h-2" delay={next()} />
        </div>
        <div className="mt-8 flex flex-col gap-6">
          {DRAFT.map((section, s) => (
            <div key={s} className="flex flex-col gap-[0.9rem]">
              <Stroke
                width={section.heading}
                height="h-[0.6rem]"
                delay={next()}
                strong
              />
              <div className="flex flex-col gap-2">
                {section.lines.map((w, l) => (
                  <Stroke
                    key={l}
                    width={w}
                    height="h-[0.45rem]"
                    delay={next()}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

/** One drafted line: grey ink drawn left to right behind a glowing violet nib. */
function Stroke({
  width,
  height,
  delay,
  strong = false,
}: {
  width: number;
  height: string;
  delay: number;
  strong?: boolean;
}) {
  return (
    <span
      className={cn('relative block', height)}
      style={{ width: `${width}%` }}
    >
      <motion.span
        className={cn(
          'absolute inset-0 origin-left rounded-full',
          strong ? 'bg-[#cfd5e2]' : 'bg-[#e6e9f0]',
        )}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay, duration: 0.55, ease: [0.3, 0, 0.2, 1] }}
      />
      <motion.span
        className="absolute top-1/2 size-[0.55rem] -translate-1/2 rounded-full bg-[#7c5cf5] shadow-[0_0_12px_4px_rgb(124_92_245/0.55)]"
        initial={{ left: '0%', opacity: 0 }}
        animate={{ left: '100%', opacity: [0, 1, 1, 0] }}
        transition={{ delay, duration: 0.55, ease: [0.3, 0, 0.2, 1] }}
      />
    </span>
  );
}

/** The writer's words, set as a page. */
function Written({ resume }: { resume: StreamedResume }) {
  return (
    <div className="flex flex-col gap-4 font-serif text-[0.78rem] leading-snug">
      {resume.name && (
        <Arrive className="text-center">
          <h2 className="font-heading text-[1.6rem] leading-tight font-semibold tracking-[-0.01em]">
            {resume.name}
          </h2>
        </Arrive>
      )}

      {resume.summary && (
        <Arrive>
          <SectionTitle>{m.resume_summary()}</SectionTitle>
          <p>{resume.summary}</p>
        </Arrive>
      )}

      {resume.experience.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle>{m.resume_experience()}</SectionTitle>
          {resume.experience.map((role, i) => (
            <Arrive key={i} className="flex flex-col gap-0.5">
              <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-semibold">
                  {role.title} · {role.company}
                </span>
                {(role.start || role.end) && (
                  <span className="font-sans text-[0.7rem] text-[#6b7280] tabular-nums">
                    {[role.start, role.end].filter(Boolean).join(' – ')}
                  </span>
                )}
              </p>
              <ul className="ms-4 flex list-disc flex-col gap-0.5">
                {role.bullets.map((bullet, j) => (
                  <motion.li
                    key={j}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={SETTLE}
                  >
                    {bullet}
                  </motion.li>
                ))}
              </ul>
            </Arrive>
          ))}
        </section>
      )}

      {resume.skills.length > 0 && (
        <Arrive>
          <SectionTitle>{m.resume_skills()}</SectionTitle>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-0.5">
            {resume.skills.map((group, i) => (
              <div key={i} className="contents">
                <dt className="font-semibold">{group.category}</dt>
                <dd>{group.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </Arrive>
      )}

      {resume.education.length > 0 && (
        <Arrive>
          <SectionTitle>{m.resume_education()}</SectionTitle>
          {resume.education.map((e, i) => (
            <p key={i}>
              <span className="font-semibold">{e.degree}</span> · {e.school}
            </p>
          ))}
        </Arrive>
      )}
    </div>
  );
}
