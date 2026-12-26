import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  LazyMotion,
  domAnimation,
  m as motion,
  useReducedMotion,
} from 'motion/react';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconX,
} from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { m, rich } from '../../i18n/index.js';
import { limitReached } from '../../relativeTime.js';
import { ANSWER_COMPONENTS } from './answers.js';
import {
  currentQuestion,
  formatElapsed,
  furthest,
  isAnswered,
  takeReducer,
  type TakeAction,
  type TakeState,
} from './take.js';
import { Alert } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { HEADING, TRACK } from './stage.js';

const LEVEL_NAME = [m.asm_level_1, m.asm_level_2, m.asm_level_3] as const;

export type TakePhase =
  'taking' | 'grading' | 'grade_failed' | 'rate_limited' | 'quota' | 'expired';

/**
 * The take (#146): one question at a time between a fixed top bar (the way
 * out, the topic, the clock) and a fixed bottom bar (Back, Next or Finish).
 * The strip under the top bar is both progress and a map: any question up to
 * the first unanswered one can be reopened from it.
 */
export function TakeScreen({
  state,
  phase,
  retryAfterS,
  onChange,
  onFinish,
  onLeave,
  onStartAgain,
}: {
  state: TakeState;
  phase: TakePhase;
  /** With `rate_limited`: seconds until the answers may be sent again. */
  retryAfterS?: number;
  onChange: (state: TakeState) => void;
  onFinish: (state: TakeState) => void;
  onLeave: () => void;
  onStartAgain: () => void;
}) {
  const reduce = useReducedMotion();
  const [leaving, setLeaving] = useState(false);
  const question = currentQuestion(state);
  const total = state.paper.questions.length;
  const value = state.answers[state.index];
  const isLast = state.index === total - 1;
  const answeredCount = state.answers.filter(isAnswered).length;
  const Answer = ANSWER_COMPONENTS[question.kind];
  /* A question the screen cannot answer must not trap the candidate. */
  const canMove = isAnswered(value) || !Answer;
  const busy = phase === 'grading';
  /* Not scored, and the same answers can be sent again. */
  const unscored = phase === 'grade_failed' || phase === 'rate_limited';
  const locked = phase !== 'taking' && !unscored;

  const dispatch = (action: TakeAction) => onChange(takeReducer(state, action));

  /* Which way the card slides: forward from the right, back from the left. */
  const previous = useRef(state.index);
  const direction = state.index >= previous.current ? 1 : -1;
  useEffect(() => {
    previous.current = state.index;
  }, [state.index]);

  const advance = () => {
    if (!canMove || locked) return;
    if (isLast) onFinish(state);
    else dispatch({ type: 'next' });
  };

  /* Letters or digits pick an option; Enter moves on. Never while typing or in a dialog. */
  const keys = useRef({ advance, dispatch, question, Answer, locked, leaving });
  keys.current = { advance, dispatch, question, Answer, locked, leaving };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const k = keys.current;
      if (
        k.locked ||
        k.leaving ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      )
        return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          'textarea, [contenteditable], [role="dialog"], [role="alertdialog"]',
        ) ||
        (target instanceof HTMLInputElement &&
          target.type !== 'radio' &&
          target.type !== 'checkbox')
      ) {
        return;
      }
      if (event.key === 'Enter') {
        if (target?.closest('button, a')) return;
        event.preventDefault();
        k.advance();
        return;
      }
      if (k.question.kind !== 'single' || !k.Answer) return;
      const key = event.key.toLowerCase();
      const pick = /^[1-9]$/.test(key)
        ? Number(key) - 1
        : /^[a-j]$/.test(key)
          ? key.charCodeAt(0) - 97
          : -1;
      if (pick >= 0 && pick < k.question.options.length) {
        event.preventDefault();
        k.dispatch({ type: 'answer', value: pick });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const promptId = `q-${question.i}-prompt`;

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="flex min-h-dvh flex-col bg-ground text-(--color-text)">
        <header className="sticky top-0 z-10 border-b border-(--color-border) bg-[color-mix(in_oklab,var(--color-bg)_86%,transparent)] backdrop-blur-md">
          <div className="mx-auto grid w-full max-w-[52rem] grid-cols-[1fr_auto_1fr] items-center gap-(--space-3) px-(--space-5) py-(--space-3) max-[700px]:px-(--space-4)">
            <Button
              variant="ghost"
              size="sm"
              className="justify-self-start"
              disabled={busy}
              onClick={() => (answeredCount > 0 ? setLeaving(true) : onLeave())}
            >
              <IconX />
              <span className="max-[520px]:sr-only">{m.asm_leave()}</span>
            </Button>
            <p className="m-0 truncate text-center text-(length:--text-sm) font-semibold">
              {state.paper.topic}
            </p>
            <Timer startedAt={state.started_at} running={!locked} />
          </div>
          <Progress
            state={state}
            onJump={(index) => dispatch({ type: 'goto', index })}
            disabled={locked}
          />
        </header>

        <main
          lang={state.paper.language}
          className="mx-auto flex w-full max-w-[44rem] flex-1 flex-col px-(--space-5) pt-(--space-8) pb-(--space-10) max-[700px]:px-(--space-4) max-[700px]:pt-(--space-6)"
        >
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.section
              key={state.index}
              aria-labelledby={promptId}
              custom={direction}
              initial={
                reduce ? { opacity: 0 } : { opacity: 0, x: 24 * direction }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                reduce ? { opacity: 0 } : { opacity: 0, x: -24 * direction }
              }
              transition={{
                duration: reduce ? 0.12 : 0.22,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <div className="flex flex-wrap items-center gap-(--space-2) text-(length:--text-sm) text-(--color-text-muted)">
                <span className="font-semibold text-(--color-accent)">
                  {m.asm_question_of({ n: state.index + 1, total })}
                </span>
                <span aria-hidden>·</span>
                <span className="rounded-full bg-(--color-accent-weak) px-(--space-2) py-0.5 text-(length:--text-xs) font-bold text-(--color-accent-ink)">
                  {LEVEL_NAME[question.level - 1]()}
                </span>
              </div>
              <h1
                id={promptId}
                className={cn(
                  HEADING,
                  'm-0 mt-(--space-3) mb-(--space-6) text-[length:clamp(var(--text-lg),1rem_+_0.9vw,var(--text-2xl))] leading-snug text-pretty whitespace-pre-line',
                )}
              >
                {question.prompt}
              </h1>
              <fieldset disabled={locked} className="m-0 min-w-0 border-0 p-0">
                {Answer ? (
                  <Answer
                    question={question}
                    value={value}
                    onChange={(next) =>
                      dispatch({ type: 'answer', value: next })
                    }
                    labelledBy={promptId}
                  />
                ) : (
                  <Alert>{m.asm_unsupported()}</Alert>
                )}
              </fieldset>
            </motion.section>
          </AnimatePresence>

          {phase === 'grade_failed' && (
            <Alert variant="destructive" className="mt-(--space-6)">
              {m.asm_grade_failed()}
            </Alert>
          )}
          {phase === 'rate_limited' && (
            <Alert variant="warning" className="mt-(--space-6)">
              {limitReached('assessment', retryAfterS)} {m.asm_answers_kept()}
            </Alert>
          )}
          {phase === 'quota' && (
            <Alert className="mt-(--space-6)">
              {rich(m.asm_quota_take, {
                plans: <Link to="/upgrade">{m.plan_see_plans()}</Link>,
              })}
            </Alert>
          )}
          {phase === 'expired' && (
            <Alert
              variant="destructive"
              className="mt-(--space-6) flex items-center gap-3"
            >
              <span className="flex-1">{m.asm_expired()}</span>
              <Button size="sm" variant="outline" onClick={onStartAgain}>
                {m.asm_start_again()}
              </Button>
            </Alert>
          )}
        </main>

        <footer className="sticky bottom-0 border-t border-(--color-border) bg-[color-mix(in_oklab,var(--color-surface)_92%,transparent)] backdrop-blur-md">
          <div className="mx-auto flex w-full max-w-[44rem] items-center justify-between gap-(--space-3) px-(--space-5) py-(--space-4) max-[700px]:px-(--space-4)">
            <Button
              variant="outline"
              size="lg"
              className="h-11 rounded-(--radius-xl) px-(--space-4)"
              disabled={state.index === 0 || locked}
              onClick={() => dispatch({ type: 'back' })}
            >
              <IconArrowLeft />
              {m.asm_prev()}
            </Button>
            {isLast && (
              <p className="m-0 hidden flex-1 text-center text-(length:--text-xs) text-(--color-text-muted) sm:block">
                {m.asm_finish_note()}
              </p>
            )}
            <Button
              size="lg"
              className="h-11 min-w-[8.5rem] rounded-(--radius-xl) px-(--space-5)"
              disabled={!canMove || locked}
              loading={busy}
              onClick={advance}
            >
              {busy
                ? m.asm_grading()
                : isLast
                  ? unscored
                    ? m.asm_try_again()
                    : m.asm_finish()
                  : m.asm_next()}
              {!busy && (isLast ? <IconCheck /> : <IconArrowRight />)}
            </Button>
          </div>
        </footer>

        <AlertDialog
          open={leaving}
          onOpenChange={(next) => !next && setLeaving(false)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{m.asm_leave_title()}</AlertDialogTitle>
              <AlertDialogDescription>
                {m.asm_leave_text()}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <Button variant="outline" onClick={() => setLeaving(false)}>
                {m.asm_keep_going()}
              </Button>
              <Button variant="destructive" onClick={onLeave}>
                {m.asm_leave()}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </LazyMotion>
  );
}

/** Counts up from the attempt's start, which survives a reload. */
function Timer({
  startedAt,
  running,
}: {
  startedAt: number;
  running: boolean;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);
  return (
    <span
      role="timer"
      aria-label={m.asm_elapsed()}
      className="inline-flex items-center gap-1.5 justify-self-end rounded-full bg-(--color-accent-weak) px-(--space-3) py-1 text-(length:--text-sm) font-bold text-(--color-accent-ink) tabular-nums"
    >
      <IconClock aria-hidden className="size-4 text-(--color-accent)" />
      {formatElapsed((now - startedAt) / 1000)}
    </span>
  );
}

function Progress({
  state,
  onJump,
  disabled,
}: {
  state: TakeState;
  onJump: (index: number) => void;
  disabled: boolean;
}) {
  const total = state.answers.length;
  const reachable = furthest(state);
  return (
    <div className="mx-auto w-full max-w-[52rem] px-(--space-5) pb-(--space-3) max-[700px]:px-(--space-4)">
      <nav aria-label={m.asm_progress()} className="flex gap-1">
        {state.answers.map((answer, index) => {
          const current = index === state.index;
          return (
            <button
              key={index}
              type="button"
              aria-label={m.asm_question_of({ n: index + 1, total })}
              aria-current={current ? 'step' : undefined}
              disabled={disabled || index > reachable}
              onClick={() => onJump(index)}
              className="group/seg flex h-4 flex-1 cursor-pointer items-center disabled:cursor-default"
            >
              <span
                className={cn(
                  TRACK,
                  'h-1.5 w-full transition-[background-color,height] duration-(--dur-base) ease-(--ease-out) group-enabled/seg:group-hover/seg:h-2',
                  isAnswered(answer) && 'bg-(--color-accent)',
                  current &&
                    'h-2 bg-(--color-accent) shadow-[0_0_0_3px_var(--color-accent-weak)]',
                )}
              />
            </button>
          );
        })}
      </nav>
    </div>
  );
}
