import { useEffect, useRef, useState, type ReactNode } from 'react';
import { m as motion, useReducedMotion } from 'motion/react';
import type { TailoredResume } from '@resumegraph/core';
import { Buddy } from '@/components/buddy/Buddy';
import { m } from '../../i18n/index.js';
import { Scene } from './Scene.js';
import { SETTLE } from './motion.js';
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
const HOLD_MS = 700;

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
      initial={{ opacity: 0, y: 12, filter: 'blur(2px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={SETTLE}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <h3 className="mb-2 border-b pb-1 font-sans text-[0.6875rem] font-semibold tracking-[0.12em] text-(--color-text-muted) uppercase">
    {children}
  </h3>
);

/**
 * The tailored résumé, written in view (#139): every part appears as soon as
 * the writer's stream holds it whole, on a sheet set like a résumé rather than
 * a log. The final result replaces it the moment it arrives.
 */
export function BuildingStep({
  progress,
  result,
  onAssembled,
}: {
  progress: string;
  /** The writer's result, once it has arrived: assembled here before moving on. */
  result?: TailoredResume;
  onAssembled?(): void;
}) {
  const streamed = useStreamed(progress);
  const resume = useAssembly(streamed, result, onAssembled);
  const parts = partsOf(resume);

  return (
    <Scene wide title={m.wiz_building_title()} lede={m.wiz_building_lede()}>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_14rem]">
        <article
          aria-label={m.resume_label()}
          aria-busy="true"
          className="mx-auto w-full max-w-3xl rounded-lg border bg-white p-10 text-[#1f2328] shadow-[0_24px_60px_-28px_rgb(15_23_42/0.35)] max-sm:p-6"
        >
          {resume.name ? (
            <Arrive>
              <h2 className="font-serif text-[1.75rem] leading-tight font-semibold">
                {resume.name}
              </h2>
            </Arrive>
          ) : (
            <div className="h-8 w-56 animate-pulse rounded bg-[#eef0f3] motion-reduce:animate-none" />
          )}

          <div className="mt-6 flex flex-col gap-6 font-serif text-[0.875rem] leading-relaxed">
            {resume.summary && (
              <Arrive>
                <SectionTitle>{m.resume_summary()}</SectionTitle>
                <p>{resume.summary}</p>
              </Arrive>
            )}

            {resume.experience.length > 0 && (
              <section className="flex flex-col gap-4">
                <SectionTitle>{m.resume_experience()}</SectionTitle>
                {resume.experience.map((role, i) => (
                  <Arrive key={i} className="flex flex-col gap-1">
                    <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="font-semibold">
                        {role.title} · {role.company}
                      </span>
                      {(role.start || role.end) && (
                        <span className="font-sans text-xs text-[#6b7280] tabular-nums">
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
                <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
                  {resume.skills.map((group, i) => (
                    <motion.div
                      key={i}
                      className="contents"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    >
                      <dt className="font-semibold">{group.category}</dt>
                      <dd>{group.items.join(', ')}</dd>
                    </motion.div>
                  ))}
                </dl>
              </Arrive>
            )}

            {resume.education.length > 0 && (
              <Arrive>
                <SectionTitle>{m.resume_education()}</SectionTitle>
                {resume.education.map((e, i) => (
                  <p key={i}>
                    <span className="font-semibold">{e.degree}</span> ·{' '}
                    {e.school}
                  </p>
                ))}
              </Arrive>
            )}

            {/* Where the writer is: a soft caret after the last readable part. */}
            <span
              aria-hidden="true"
              className="inline-block h-4 w-0.5 animate-pulse rounded-full bg-primary motion-reduce:animate-none"
            />
          </div>
        </article>

        <aside
          className="flex flex-col items-center gap-3 text-center lg:sticky lg:top-6"
          aria-live="polite"
        >
          <Buddy mood="hustle" size={112} />
          <p className="text-sm text-(--color-text-muted)">
            {parts > 0 ? m.tailor_writing() : m.wiz_building_lede()}
          </p>
        </aside>
      </div>
    </Scene>
  );
}
