import { useId, useState } from 'react';
import {
  IconCheck,
  IconChevronDown,
  IconClock,
  IconRefresh,
  IconTarget,
  IconWorld,
  IconX,
} from '@tabler/icons-react';
import {
  LEVEL_NAMES,
  type AssessmentPaper,
  type AssessmentResultView,
  type GradeAssessmentResponse,
  type VerdictBand,
} from '@resumegraph/core';
import { m } from '../../i18n/index.js';
import type { AssessmentsClient } from '../../api/assessments.js';
import { formatElapsed } from './take.js';
import { EYEBROW, HEADING, STAGE, TILE, TRACK } from './stage.js';
import { Buddy } from '@/components/buddy/Buddy';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { ScoreRing } from '@/components/ScoreRing';
import { cn } from '@/lib/utils';

const BAND: Record<
  VerdictBand,
  { title: () => string; text: (p: { topic: string }) => string }
> = {
  excellent: { title: m.asm_band_excellent, text: m.asm_band_excellent_text },
  strong: { title: m.asm_band_strong, text: m.asm_band_strong_text },
  good: { title: m.asm_band_good, text: m.asm_band_good_text },
  practice: { title: m.asm_band_practice, text: m.asm_band_practice_text },
};

const LEVEL_LABEL = {
  easy: m.asm_level_1,
  medium: m.asm_level_2,
  hard: m.asm_level_3,
} as const;

const LETTERS = 'ABCDEFGHIJ';

/** The scored attempt (#146): the number, what it means, and what was missed. */
export function AssessmentResults({
  client,
  slug,
  paper,
  graded,
  onPublished,
  onRetake,
  onBackToTopic,
  onDone,
}: {
  client: AssessmentsClient;
  slug: string;
  paper: AssessmentPaper;
  graded: GradeAssessmentResponse;
  onPublished: (result: AssessmentResultView) => void;
  onRetake: () => void;
  onBackToTopic: () => void;
  onDone: () => void;
}) {
  const band = BAND[graded.band];
  const topic = paper.topic;

  return (
    <div className={STAGE}>
      <main className="mx-auto w-full max-w-[44rem] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-500">
        <section
          aria-labelledby="asm-verdict"
          className="relative overflow-hidden rounded-(--radius-2xl) border border-(--color-border) bg-(--color-surface) px-(--space-8) pt-(--space-8) pb-(--space-6) text-center shadow-(--shadow-sm) max-[700px]:px-(--space-5)"
        >
          {(graded.band === 'excellent' || graded.band === 'strong') && (
            <Confetti />
          )}
          <p className={EYEBROW}>{topic}</p>
          <div className="relative mx-auto mt-(--space-5) w-fit">
            <ScoreRing
              value={graded.percent}
              size={168}
              animate
              toned
              label={m.asm_your_score()}
              className="[&>span]:text-[2.5rem]!"
            />
            {graded.band === 'excellent' && (
              <Buddy
                mood="celebrate"
                size={64}
                className="absolute -right-12 -bottom-2 max-[520px]:hidden"
              />
            )}
          </div>
          <h1
            id="asm-verdict"
            className={cn(
              HEADING,
              'm-0 mt-(--space-5) text-(length:--text-2xl)',
            )}
          >
            {band.title()}
          </h1>
          <p className="mx-auto m-0 mt-(--space-2) max-w-[30rem] text-(length:--text-base) text-pretty text-(--color-text-muted)">
            {band.text({ topic })}
          </p>

          <ul className="m-0 mt-(--space-6) grid list-none grid-cols-2 gap-(--space-3) p-0 max-[420px]:grid-cols-1">
            <Stat icon={IconTarget}>
              {m.asm_correct_of({ score: graded.score, total: graded.total })}
            </Stat>
            <Stat icon={IconClock}>
              {m.asm_time_taken({ time: formatElapsed(graded.duration_s) })}
            </Stat>
          </ul>

          <h2
            className={cn(
              HEADING,
              'm-0 mt-(--space-6) text-left text-(length:--text-base)',
            )}
          >
            {m.asm_by_level()}
          </h2>
          <ul className="m-0 mt-(--space-3) grid list-none gap-(--space-3) p-0">
            {LEVEL_NAMES.map((level) => {
              const { score, total } = graded.by_level[level];
              if (total === 0) return null;
              const pct = Math.round((score / total) * 100);
              return (
                <li
                  key={level}
                  className="grid grid-cols-[5rem_1fr_3rem] items-center gap-(--space-3) text-(length:--text-sm)"
                >
                  <span className="text-left font-medium">
                    {LEVEL_LABEL[level]()}
                  </span>
                  <span
                    aria-hidden
                    className={cn(TRACK, 'h-2 overflow-hidden')}
                  >
                    <span
                      className="block h-full origin-left rounded-full bg-(--color-accent)"
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                  <span className="text-right tabular-nums text-(--color-text-muted)">
                    {m.asm_level_score({ score, total })}
                  </span>
                </li>
              );
            })}
          </ul>

          <Publish
            client={client}
            slug={slug}
            initial={graded.result.public}
            onPublished={onPublished}
          />

          <div className="mt-(--space-6) flex flex-wrap items-center justify-center gap-(--space-3) max-[520px]:grid max-[520px]:grid-cols-2">
            <Button
              variant="outline"
              size="lg"
              className="h-11 rounded-(--radius-xl) px-(--space-4)"
              onClick={onRetake}
            >
              <IconRefresh />
              {m.asm_retake()}
            </Button>
            <Button
              size="lg"
              className="h-11 min-w-[8rem] rounded-(--radius-xl) px-(--space-5)"
              onClick={onDone}
            >
              {m.asm_done()}
            </Button>
          </div>
          <Button
            variant="link"
            size="sm"
            className="mt-(--space-2)"
            onClick={onBackToTopic}
          >
            {m.asm_back_to_topic({ topic })}
          </Button>
        </section>

        <Review paper={paper} graded={graded} />
      </main>
    </div>
  );
}

const CONFETTI = ['--tile-1-ink', '--color-accent', '--tile-3-ink', '--tile-2'];

/** A short burst over a strong score. Gone under reduced motion. */
function Confetti() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 h-72 overflow-hidden motion-reduce:hidden"
    >
      {Array.from({ length: 20 }, (_, i) => (
        <span
          key={i}
          className="absolute -top-2 size-2 animate-confetti rounded-[2px]"
          style={{
            left: `${4 + i * 4.8}%`,
            background: `var(${CONFETTI[i % CONFETTI.length]})`,
            animationDelay: `${(i * 7) % 40}0ms`,
          }}
        />
      ))}
    </div>
  );
}

function Stat({
  icon: Icon,
  children,
}: {
  icon: typeof IconClock;
  children: React.ReactNode;
}) {
  return (
    <li
      className={cn(
        TILE,
        'flex items-center justify-center gap-(--space-2) px-(--space-3) py-(--space-3) text-(length:--text-sm) font-semibold',
      )}
    >
      <Icon aria-hidden className="size-4.5 text-(--color-accent)" />
      {children}
    </li>
  );
}

/** Opt in, per topic, to the best score on every shared resume link. */
function Publish({
  client,
  slug,
  initial,
  onPublished,
}: {
  client: AssessmentsClient;
  slug: string;
  initial: boolean;
  onPublished: (result: AssessmentResultView) => void;
}) {
  const id = useId();
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const toggle = async (next: boolean) => {
    setOn(next);
    setBusy(true);
    setFailed(false);
    try {
      onPublished(await client.setPublic(slug, next));
    } catch {
      setOn(!next);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-(--space-6) rounded-(--radius-xl) border border-(--color-border) px-(--space-4) py-(--space-3) text-left">
      <div className="flex items-center gap-(--space-3)">
        <IconWorld
          aria-hidden
          className="size-5 shrink-0 text-(--color-text-muted)"
        />
        <div className="min-w-0 flex-1">
          <label
            htmlFor={id}
            className="block cursor-pointer text-(length:--text-sm) font-semibold"
          >
            {m.asm_publish()}
          </label>
          <p className="m-0 text-(length:--text-xs) text-(--color-text-muted)">
            {m.asm_publish_hint()}
          </p>
        </div>
        <Switch
          id={id}
          checked={on}
          disabled={busy}
          onCheckedChange={(next) => void toggle(next)}
        />
      </div>
      {failed && (
        <p role="alert" className="m-0 mt-(--space-2) text-sm text-destructive">
          {m.asm_publish_failed()}
        </p>
      )}
    </div>
  );
}

function Review({
  paper,
  graded,
}: {
  paper: AssessmentPaper;
  graded: GradeAssessmentResponse;
}) {
  const [open, setOpen] = useState(graded.band === 'practice');
  const panel = useId();
  const byIndex = new Map(paper.questions.map((q) => [q.i, q]));

  return (
    <section className="mt-(--space-5) rounded-(--radius-2xl) border border-(--color-border) bg-(--color-surface) shadow-(--shadow-sm)">
      <h2 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => setOpen((o) => !o)}
          className="flex w-full cursor-pointer items-center justify-between gap-(--space-3) rounded-(--radius-2xl) px-(--space-6) py-(--space-4) text-left font-heading text-(length:--text-base) font-extrabold tracking-(--tracking-snug) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) max-[700px]:px-(--space-5)"
        >
          {m.asm_review_title()}
          <IconChevronDown
            aria-hidden
            className={cn(
              'size-5 text-(--color-text-muted) transition-transform duration-(--dur-base)',
              open && 'rotate-180',
            )}
          />
        </button>
      </h2>
      {open && (
        <ol
          id={panel}
          className="m-0 grid list-none gap-(--space-4) border-t border-(--color-border) px-(--space-6) py-(--space-5) max-[700px]:px-(--space-5)"
        >
          {graded.review.map((item, n) => {
            const question = byIndex.get(item.i);
            if (!question) return null;
            const chosen = Array.isArray(item.chosen)
              ? item.chosen
              : item.chosen === null
                ? []
                : [item.chosen];
            return (
              <li key={item.i} className="grid gap-(--space-2)">
                <div className="flex items-start gap-(--space-3)">
                  <span
                    className={cn(
                      'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full',
                      item.correct
                        ? 'bg-(--color-success-weak) text-(--color-success-ink)'
                        : 'bg-(--color-danger-weak) text-(--color-danger-ink)',
                    )}
                  >
                    {item.correct ? (
                      <IconCheck
                        className="size-4"
                        aria-label={m.asm_review_right()}
                      />
                    ) : (
                      <IconX
                        className="size-4"
                        aria-label={m.asm_review_wrong()}
                      />
                    )}
                  </span>
                  <p className="m-0 flex-1 font-medium text-pretty whitespace-pre-line">
                    <span className="text-(--color-text-muted)">{n + 1}. </span>
                    {question.prompt}
                  </p>
                </div>
                <dl className="m-0 ml-9 grid gap-1 text-(length:--text-sm)">
                  {!item.correct && (
                    <div className="flex gap-(--space-2)">
                      <dt className="shrink-0 text-(--color-text-muted)">
                        {m.asm_review_yours()}
                      </dt>
                      <dd className="m-0 text-(--color-danger-ink)">
                        {chosen.length
                          ? chosen
                              .map(
                                (c) =>
                                  `${LETTERS[c] ?? c + 1}. ${question.options[c] ?? ''}`,
                              )
                              .join(' · ')
                          : m.asm_review_none()}
                      </dd>
                    </div>
                  )}
                  <div className="flex gap-(--space-2)">
                    <dt className="shrink-0 text-(--color-text-muted)">
                      {m.asm_review_correct()}
                    </dt>
                    <dd className="m-0 font-medium text-(--color-success-ink)">
                      {`${LETTERS[item.answer] ?? item.answer + 1}. ${question.options[item.answer] ?? ''}`}
                    </dd>
                  </div>
                </dl>
                {item.explanation && (
                  <p
                    className={cn(
                      TILE,
                      'm-0 ml-9 px-(--space-3) py-(--space-2) text-(length:--text-sm) text-pretty',
                    )}
                  >
                    {item.explanation}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
