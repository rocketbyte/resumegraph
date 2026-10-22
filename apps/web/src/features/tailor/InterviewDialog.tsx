import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  KNOWLEDGE_BASE,
  type AnswerAttribution,
  type JobSummary,
  type Question,
  type RoleOption,
} from '@resumegraph/core';
import type { UseRun } from '../../hooks/useRun.js';
import { ruleStatement } from '../../i18n/core-text.js';
import { m, rich } from '../../i18n/index.js';
import { Buddy } from '@/components/buddy/Buddy';
import { cn } from '@/lib/utils';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBulb,
  IconCheck,
  IconWand,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export interface InterviewDialogProps {
  run: UseRun;
  open: boolean;
  /** The candidate left: before starting, or after confirming. */
  onClose(): void;
}

/** The choices that are not one of the candidate's own roles. */
const ELSEWHERE = [
  {
    kind: 'outside_work' as const,
    label: m.coach_else_outside,
    detail: m.coach_else_outside_detail,
  },
  {
    kind: 'role_not_in_record' as const,
    label: m.coach_else_unlisted,
    detail: m.coach_else_unlisted_detail,
  },
  {
    kind: 'general' as const,
    label: m.coach_else_general,
    detail: m.coach_else_general_detail,
  },
];

function roleLabel(role: RoleOption): string {
  return m.coach_role_label(role);
}

/** "2024-02 – Present" as "2024 – Present": the month adds width, not meaning. */
const years = (role: RoleOption) => {
  const y = (d: string) => (/^\d{4}/.test(d) ? d.slice(0, 4) : d);
  const start = y(role.start);
  const end = y(role.end);
  return start === end ? start : `${start} – ${end}`;
};

export const questionLabel = (index: number, total: number) =>
  m.coach_question_of({ index: index + 1, total });

/**
 * Animates the panel's height to whatever its content measures, so a step
 * that holds more grows into it rather than jumping.
 */
function AutoHeight({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | undefined>();

  useLayoutEffect(() => {
    const el = inner.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="transition-[height] duration-280 ease-(--ease-out) motion-reduce:transition-none"
      style={{ height }}
    >
      <div ref={inner}>{children}</div>
    </div>
  );
}

function Brief({
  job,
  questions,
  matchScore,
}: {
  job: JobSummary | null;
  questions: readonly Question[];
  matchScore: number | null;
}) {
  const mustHave = questions.filter((q) => q.priority === 'must_have').length;
  const where = job
    ? [job.company, job.seniority].filter(Boolean).join(' · ')
    : '';

  return (
    <div className="flex flex-col items-center gap-(--space-5) px-(--space-2) pt-(--space-2) text-center">
      <Buddy mood="greeting" size={112} />
      <h3 className="m-0 max-w-[30rem] text-(length:--text-xl) leading-(--leading-tight) font-bold tracking-(--tracking-snug) text-(--color-text) max-[40rem]:text-(length:--text-lg)">
        {job ? m.coach_brief_for({ title: job.title }) : m.coach_brief()}
      </h3>
      {where && (
        <p className="mt-[calc(var(--space-4)*-1)] mb-0 text-(--color-text-muted)">
          {where}
        </p>
      )}
      <p className="mx-auto my-0 max-w-[34rem] text-(--color-text-muted)">
        {m.coach_hello()}
      </p>

      <ul className="m-0 flex list-none justify-center rounded-(--radius-xl) bg-(--color-surface-2) px-(--space-2) py-(--space-3) [&_li]:flex [&_li]:min-w-28 [&_li]:flex-col [&_li]:items-center [&_li]:px-(--space-5) [&_li+li]:border-l [&_li+li]:border-(--color-border) [&_strong]:text-(length:--text-xl) [&_strong]:leading-[1.1] [&_strong]:font-bold [&_strong]:text-(--color-text) [&_span]:text-(length:--text-xs) [&_span]:text-(--color-text-muted) max-[40rem]:[&_li]:min-w-0 max-[40rem]:[&_li]:px-(--space-3)">
        <li>
          <strong>{questions.length}</strong>
          <span>{m.coach_fact_questions({ count: questions.length })}</span>
        </li>
        {mustHave > 0 && (
          <li>
            <strong>{mustHave}</strong>
            <span>{m.coach_fact_must({ count: mustHave })}</span>
          </li>
        )}
        {matchScore != null && (
          <li>
            <strong>{matchScore}%</strong>
            <span>{m.coach_fact_match()}</span>
          </li>
        )}
      </ul>

      {job && job.keywords.length > 0 && (
        <div className="flex flex-col items-center gap-(--space-2)">
          <p className="m-0 text-(length:--text-xs) font-semibold tracking-(--tracking-caps) text-(--color-text-subtle) uppercase">
            {m.coach_asks_for()}
          </p>
          <ul className="m-0 flex list-none flex-wrap justify-center gap-(--space-2) p-0 [&_li]:rounded-(--radius-full) [&_li]:bg-(--color-accent-surface) [&_li]:px-(--space-3) [&_li]:py-(--space-1) [&_li]:text-(length:--text-sm) [&_li]:text-(--color-accent-ink)">
            {job.keywords.map((kw) => (
              <li key={kw}>{kw}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="m-0 text-(length:--text-sm) text-(--color-text-subtle)">
        {m.coach_brief_note()} {m.coach_brief_ai()}
      </p>
    </div>
  );
}

/** A section's number, which becomes a tick once that part is filled in. */
export function StepMark({ n, done }: { n: number; done: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex size-[1.375rem] flex-none items-center justify-center rounded-(--radius-full) bg-(--color-accent-weak) text-(length:--text-xs) font-bold text-(--color-accent) transition-[background,color] duration-(--dur-base) ease-(--ease-out)',
        done &&
          'animate-coach-pop bg-(--color-success) text-(--color-on-accent) motion-reduce:animate-none',
      )}
      aria-hidden="true"
    >
      {done ? <IconCheck size={12} /> : n}
    </span>
  );
}

export function WhereDidThisHappen({
  roles,
  value,
  onChange,
  name,
}: {
  roles: readonly RoleOption[];
  value: AnswerAttribution | undefined;
  onChange(next: AnswerAttribution | undefined): void;
  name: string;
}) {
  const chosen = value?.kind === 'roles' ? value.role_keys : [];

  function toggleRole(key: string) {
    const next = chosen.includes(key)
      ? chosen.filter((k) => k !== key)
      : [...chosen, key];
    onChange(next.length > 0 ? { kind: 'roles', role_keys: next } : undefined);
  }

  return (
    <fieldset
      className="m-0 flex min-w-0 flex-col gap-(--space-2) border-0 p-0"
      aria-describedby={`${name}-hint`}
    >
      <legend className="m-0 flex w-full items-center gap-(--space-2) p-0">
        <StepMark n={2} done={value !== undefined} />
        <span className="m-0 text-[0.9375rem] font-semibold text-(--color-text)">
          {m.coach_where_title()}
        </span>
      </legend>
      <p
        id={`${name}-hint`}
        className="mt-0 mr-0 mb-(--space-1) ml-[calc(1.375rem+var(--space-2))] text-[0.8125rem] text-(--color-text-muted)"
      >
        {m.coach_where_hint()}
      </p>
      <div className="grid grid-cols-2 gap-(--space-2) max-[52rem]:grid-cols-1">
        {roles.map((role) => {
          const on = chosen.includes(role.role_key);
          return (
            <label
              key={role.role_key}
              data-on={on || undefined}
              className={cn(
                'group/role relative grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-(--space-3) gap-y-px rounded-lg border border-transparent bg-(--color-surface-2) px-(--space-3) py-[0.625rem] transition-[border-color,background,scale] duration-(--dur-fast) ease-(--ease-out) hover:border-(--color-border) active:scale-99 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-(--color-focus-ring) motion-reduce:transition-none [&_input]:pointer-events-none [&_input]:absolute [&_input]:opacity-0',
                on &&
                  'border-(--color-accent) bg-(--color-accent-surface) hover:border-(--color-accent)',
              )}
            >
              <input
                type="checkbox"
                aria-label={roleLabel(role)}
                checked={on}
                onChange={() => toggleRole(role.role_key)}
              />
              <span
                className="col-start-2 row-span-2 row-start-1 inline-flex size-[1.125rem] items-center justify-center rounded-(--radius-full) border-[1.5px] border-(--color-border-strong) bg-(--color-surface) text-transparent transition-all duration-(--dur-fast) ease-(--ease-out) motion-reduce:transition-none group-data-on/role:border-(--color-accent) group-data-on/role:bg-(--color-accent) group-data-on/role:text-(--color-on-accent)"
                aria-hidden="true"
              >
                <IconCheck size={12} />
              </span>
              <span className="overflow-hidden text-(length:--text-sm) font-semibold text-ellipsis whitespace-nowrap text-(--color-text)">
                {role.title}
              </span>
              <span className="overflow-hidden text-(length:--text-xs) text-ellipsis whitespace-nowrap text-(--color-text-muted)">
                {role.company} · {years(role)}
              </span>
            </label>
          );
        })}
      </div>
      <p className="mt-(--space-2) mb-0 text-[0.8125rem] text-(--color-text-subtle)">
        {m.coach_where_or()}
      </p>
      <div className="flex flex-wrap gap-(--space-2)">
        {ELSEWHERE.map((option) => {
          const on = value?.kind === option.kind;
          return (
            <label
              key={option.kind}
              className={cn(
                'relative inline-flex cursor-pointer items-center rounded-(--radius-full) border border-transparent bg-(--color-surface-2) px-(--space-3) py-[0.3125rem] text-[0.8125rem] text-(--color-text-muted) transition-[border-color,background,scale] duration-(--dur-fast) ease-(--ease-out) hover:border-(--color-border) hover:text-(--color-text) has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-(--color-focus-ring) motion-reduce:transition-none [&_input]:pointer-events-none [&_input]:absolute [&_input]:opacity-0',
                on &&
                  'border-(--color-accent) bg-(--color-accent-surface) text-(--color-accent-ink) hover:border-(--color-accent) hover:text-(--color-accent-ink)',
              )}
              title={option.detail()}
            >
              <input
                type="radio"
                name={name}
                aria-label={`${option.label()} — ${option.detail()}`}
                checked={on}
                onChange={() => onChange({ kind: option.kind })}
              />
              {option.label()}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * The interview, as a dialog over whatever page it was opened from.
 *
 * A briefing first, then one question per card. The questions are the run's
 * static array and nothing here calls a model; answers stay in the run's state
 * and leave in one batch after the last card, exactly as before.
 */
export function InterviewDialog({ run, open, onClose }: InterviewDialogProps) {
  const [started, setStarted] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [backwards, setBackwards] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const [text, setText] = useState('');
  const [where, setWhere] = useState<AnswerAttribution | undefined>();
  const box = useRef<HTMLTextAreaElement>(null);

  const { phase, questions, cursor, currentQuestion: question, given } = run;
  const total = questions.length;
  const last = cursor + 1 >= total;

  const tips = useMemo(
    () =>
      KNOWLEDGE_BASE.rules
        .filter((r) => r.dimension === 'impact-quantification')
        .slice(0, 2),
    [],
  );

  /*
   * A fresh opening starts on the briefing. A layout effect, so it has run
   * before the candidate can press anything: a passive one could land after a
   * fast click on Start and undo it.
   */
  useLayoutEffect(() => {
    if (!open) return;
    setStarted(false);
    setLeaving(false);
  }, [open, run.runId]);

  /* Each card shows the answer already given to it, if the candidate came
     back — set before paint, for the same reason. */
  const requirementId = question?.requirement_id;
  useLayoutEffect(() => {
    if (!requirementId) return;
    setText(given[requirementId]?.answer ?? '');
    setWhere(given[requirementId]?.attribution);
    // Only when the card changes: `given` updating under it must not reset typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requirementId]);

  useEffect(() => {
    if (open && started && !leaving)
      box.current?.focus({ preventScroll: true });
  }, [open, started, leaving, cursor]);

  /* The answer box grows with what is typed into it. */
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [text, started, cursor]);

  const roles = question?.role_options ?? [];
  const asksWhere = roles.length > 0;
  const ready = text.trim().length > 0 && (!asksWhere || where !== undefined);
  const dirty = cursor > 0 || text.trim().length > 0;

  function next() {
    if (!ready) return;
    setBackwards(false);
    run.answer(text.trim(), where);
  }

  function back() {
    setBackwards(true);
    if (cursor === 0) setStarted(false);
    else run.back();
  }

  function onAnswerKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      next();
    }
  }

  function requestClose() {
    if (phase === 'writing' || phase === 'analyzing') return;
    if (phase === 'interview' && started && dirty) setLeaving(true);
    else onClose();
  }

  const view: 'loading' | 'brief' | 'ask' | 'leaving' | 'writing' | 'error' =
    phase === 'analyzing'
      ? 'loading'
      : phase === 'writing'
        ? 'writing'
        : phase === 'error'
          ? 'error'
          : leaving
            ? 'leaving'
            : started && question
              ? 'ask'
              : 'brief';

  const trimmed = text.trim();
  /* A nudge toward a concrete answer, from the text alone. */
  const nudge =
    trimmed.length === 0
      ? null
      : /\d/.test(trimmed)
        ? { good: true, text: m.coach_nudge_good() }
        : trimmed.length > 60
          ? {
              good: false,
              text: m.coach_nudge_number(),
            }
          : null;
  const waitingOn =
    trimmed.length === 0
      ? m.coach_wait_answer()
      : asksWhere && where === undefined
        ? m.coach_wait_where()
        : null;

  const footer =
    view === 'brief' ? (
      <Button
        size="lg"
        className="min-w-64 shadow-(--shadow-accent) max-[40rem]:w-full max-[40rem]:min-w-0"
        onClick={() => {
          setBackwards(false);
          setStarted(true);
        }}
      >
        {cursor > 0 ? m.coach_resume() : m.coach_start()}
        <IconArrowRight size={18} />
      </Button>
    ) : view === 'ask' ? (
      <>
        <Button variant="ghost" onClick={back}>
          <IconArrowLeft size={16} />
          {m.common_back()}
        </Button>
        <span
          className="inline-flex items-center gap-[3px] text-[0.8125rem] text-(--color-text-subtle) max-[40rem]:hidden [&_kbd]:rounded-(--radius-sm) [&_kbd]:border [&_kbd]:border-b-2 [&_kbd]:border-(--color-border) [&_kbd]:bg-(--color-surface) [&_kbd]:px-[0.4em] [&_kbd]:font-[inherit] [&_kbd]:text-(length:--text-xs)"
          aria-live="polite"
        >
          {waitingOn ??
            rich(m.coach_enter_to_continue, {
              keys: (
                <>
                  <kbd>⌘</kbd>
                  <kbd>Enter</kbd>
                </>
              ),
            })}
        </span>
        <Button disabled={!ready} onClick={next}>
          {last ? m.coach_generate() : m.coach_next()}
          {last ? <IconWand size={16} /> : <IconArrowRight size={16} />}
        </Button>
      </>
    ) : view === 'leaving' ? (
      <>
        <Button variant="outline" onClick={onClose}>
          {m.coach_leave()}
        </Button>
        <Button onClick={() => setLeaving(false)}>{m.coach_keep()}</Button>
      </>
    ) : view === 'error' ? (
      <>
        <Button
          variant={run.canRetry ? 'outline' : 'default'}
          onClick={onClose}
        >
          {m.common_close()}
        </Button>
        {/* The run is kept: the server resumes it from the step that failed,
            asking nothing again. */}
        {run.canRetry && (
          <Button onClick={run.retry}>{m.common_try_again()}</Button>
        )}
      </>
    ) : undefined;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) requestClose();
      }}
    >
      <DialogContent
        size="wide"
        showCloseButton={view !== 'writing' && view !== 'loading'}
        closeLabel={m.common_close()}
        className="max-h-[min(92vh,60rem)] overflow-hidden transition-[max-width,padding] ease-(--ease-out) motion-reduce:transition-none"
      >
        <DialogHeader>
          <DialogTitle>
            {
              <span className="inline-flex items-center gap-(--space-2) text-(length:--text-sm) font-semibold text-(--color-text)">
                <Buddy mood="idle" size={30} />
                {m.coach_title()}
                {run.job && view === 'ask' && (
                  <span className="border-l border-(--color-border) pl-(--space-2) font-normal text-(--color-text-muted) max-[40rem]:hidden">
                    {run.job.title}
                  </span>
                )}
              </span>
            }
          </DialogTitle>
        </DialogHeader>
        <DialogBody>
          <AutoHeight>
            <div
              key={view === 'ask' ? `ask-${cursor}` : view}
              className={cn(
                'animate-coach-in motion-reduce:animate-none',
                backwards && 'animate-coach-back',
              )}
            >
              {view === 'loading' && (
                <div
                  className="flex flex-col items-center gap-(--space-3) px-(--space-2) pt-(--space-6) pb-(--space-4) text-center [&_p]:m-0 [&_p]:max-w-[28rem] [&_p]:leading-(--leading-normal) [&_p]:text-(--color-text-muted) [&_strong]:text-(--color-text)"
                  aria-live="polite"
                >
                  <Buddy mood="thinking" size={104} />
                  <p>{m.coach_loading()}</p>
                </div>
              )}

              {view === 'brief' && (
                <Brief
                  job={run.job}
                  questions={questions}
                  matchScore={run.matchScore}
                />
              )}

              {view === 'ask' && question && (
                <div className="flex flex-col gap-(--space-5)">
                  <div className="flex items-center gap-(--space-4)">
                    <span className="flex-none text-[0.8125rem] font-semibold text-(--color-text-muted)">
                      {questionLabel(cursor, total)}
                    </span>
                    <div className="flex flex-1 gap-[4px]" aria-hidden="true">
                      {questions.map((q, i) => (
                        <span
                          key={q.requirement_id}
                          className={cn(
                            "relative h-[4px] flex-1 overflow-hidden rounded-(--radius-full) bg-(--color-surface-3) after:absolute after:inset-0 after:w-0 after:rounded-[inherit] after:bg-(--color-accent) after:transition-[width] after:duration-420 after:ease-(--ease-out) after:content-[''] motion-reduce:after:transition-none",
                            i < cursor && 'after:w-full',
                            i === cursor && 'after:w-1/2 after:opacity-45',
                          )}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-(--space-5)">
                    {/* The buddy asks; once an answer is under way it takes notes. */}
                    <div className="flex items-start gap-(--space-3)">
                      <Buddy
                        mood={trimmed.length > 0 ? 'writing' : 'idle'}
                        size={64}
                        className="-mt-[6px] max-[40rem]:size-[44px]"
                      />
                      <div className="relative flex min-w-0 flex-1 flex-col gap-(--space-2) rounded-(--radius-xl) rounded-tl-(--radius-sm) bg-(--color-accent-surface) px-(--space-5) py-(--space-4) before:absolute before:top-[14px] before:-left-[7px] before:size-[14px] before:rotate-45 before:rounded-[2px] before:bg-inherit before:content-['']">
                        <p className="m-0 flex flex-wrap items-center gap-(--space-2) text-[0.8125rem] leading-[1.4] text-(--color-text-muted)">
                          <Badge
                            variant={
                              question.priority === 'must_have'
                                ? 'warning'
                                : 'secondary'
                            }
                          >
                            {question.priority === 'must_have'
                              ? m.coach_must_have()
                              : m.coach_nice_to_have()}
                          </Badge>
                          <span>{question.requirement}</span>
                        </p>
                        <p
                          className="m-0 text-[1.1875rem] leading-[1.4] font-semibold tracking-[-0.01em] text-(--color-text)"
                          aria-live="polite"
                        >
                          {question.question}
                        </p>
                      </div>
                    </div>

                    <section className="flex flex-col gap-(--space-2)">
                      <div className="m-0 flex w-full items-center gap-(--space-2) p-0">
                        <StepMark n={1} done={trimmed.length > 0} />
                        <h4 className="m-0 text-[0.9375rem] font-semibold text-(--color-text)">
                          {m.coach_your_answer()}
                        </h4>
                        <button
                          type="button"
                          className="ms-auto inline-flex flex-none cursor-pointer items-center gap-(--space-1) bg-transparent p-0 text-[0.8125rem] text-(--color-accent) hover:underline"
                          aria-expanded={showTips}
                          onClick={() => setShowTips((s) => !s)}
                        >
                          <IconBulb size={14} />
                          {m.coach_tips()}
                        </button>
                      </div>
                      {showTips && (
                        <ul className="m-0 grid animate-coach-rise list-none gap-(--space-2) rounded-lg bg-(--color-accent-surface) px-(--space-4) py-(--space-3) text-[0.8125rem] leading-[1.5] text-(--color-text-muted) [&_li]:flex [&_li]:gap-(--space-2) [&_svg]:mt-[0.2em] [&_svg]:flex-none [&_svg]:text-(--color-accent)">
                          {tips.map((tip) => (
                            <li key={tip.id}>
                              <IconCheck size={14} />
                              <span>{ruleStatement(tip)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <Textarea
                        ref={box}
                        className="max-h-72 resize-none hover:border-(--color-border) focus:bg-(--color-surface) motion-reduce:transition-none"
                        aria-label={m.coach_answer_label({
                          question: questionLabel(cursor, total),
                        })}
                        rows={4}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        onKeyDown={onAnswerKey}
                        placeholder={m.coach_placeholder()}
                      />
                      <p
                        className={cn(
                          'm-0 flex min-h-[1.125rem] items-center gap-(--space-1) text-[0.8125rem] text-(--color-text-subtle)',
                          nudge?.good && 'text-(--color-success-ink)',
                        )}
                      >
                        {nudge && (
                          <>
                            {nudge.good ? (
                              <IconCheck size={14} />
                            ) : (
                              <IconBulb size={14} />
                            )}
                            {nudge.text}
                          </>
                        )}
                      </p>
                    </section>

                    {asksWhere && (
                      <section className="flex flex-col gap-(--space-2)">
                        <WhereDidThisHappen
                          roles={roles}
                          value={where}
                          onChange={setWhere}
                          name={`where-${question.requirement_id}`}
                        />
                      </section>
                    )}
                  </div>
                </div>
              )}

              {view === 'leaving' && (
                <div className="flex flex-col items-center gap-(--space-3) px-(--space-2) pt-(--space-6) pb-(--space-4) text-center [&_p]:m-0 [&_p]:max-w-[28rem] [&_p]:leading-(--leading-normal) [&_p]:text-(--color-text-muted) [&_strong]:text-(--color-text)">
                  <Buddy mood="wave" size={88} />
                  <h3 className="m-0 max-w-[30rem] text-(length:--text-xl) leading-(--leading-tight) font-bold tracking-(--tracking-snug) text-(--color-text) max-[40rem]:text-(length:--text-lg)">
                    {m.coach_leave_title()}
                  </h3>
                  <p>{m.coach_leave_text()}</p>
                </div>
              )}

              {view === 'writing' && (
                <div
                  className="flex flex-col items-center gap-(--space-3) px-(--space-2) pt-(--space-6) pb-(--space-4) text-center [&_p]:m-0 [&_p]:max-w-[28rem] [&_p]:leading-(--leading-normal) [&_p]:text-(--color-text-muted) [&_strong]:text-(--color-text)"
                  aria-live="polite"
                >
                  <Buddy mood="hustle" size={120} />
                  <p>
                    <strong>{m.tailor_writing()}</strong>
                  </p>
                  <p className="text-(length:--text-sm)">
                    {m.coach_writing_sub({ count: total })}
                  </p>
                </div>
              )}

              {view === 'error' && (
                <div
                  className="flex flex-col items-center gap-(--space-3) px-(--space-2) pt-(--space-6) pb-(--space-4) text-center [&_p]:m-0 [&_p]:max-w-[28rem] [&_p]:leading-(--leading-normal) [&_p]:text-(--color-text-muted) [&_strong]:text-(--color-text)"
                  role="alert"
                >
                  <p>
                    <strong>{m.crash_title()}</strong>
                  </p>
                  <p className="text-(length:--text-sm)">{run.error}</p>
                </div>
              )}
            </div>
          </AutoHeight>
        </DialogBody>
        <DialogFooter>{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
