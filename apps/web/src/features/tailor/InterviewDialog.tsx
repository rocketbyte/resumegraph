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
} from '@cvgs/core';
import type { UseRun } from '../../hooks/useRun.js';
import {
  Badge,
  Button,
  cx,
  Dialog,
  Icon,
  Loader,
  Textarea,
} from '../../ui/index.js';
import { ruleStatement } from '../../i18n/core-text.js';
import './interview.css';
import { m, rich } from '../../i18n/index.js';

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

const questionLabel = (index: number, total: number) =>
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
    <div className="coach-grow" style={{ height }}>
      <div ref={inner}>{children}</div>
    </div>
  );
}

const PLAN = [
  {
    icon: 'target' as const,
    title: m.coach_plan_1_title,
    body: m.coach_plan_1_body,
  },
  {
    icon: 'edit' as const,
    title: m.coach_plan_2_title,
    body: m.coach_plan_2_body,
  },
  {
    icon: 'work' as const,
    title: m.coach_plan_3_title,
    body: m.coach_plan_3_body,
  },
];

/** The three things every answer needs, said once, in the briefing. */
function CoachPlan() {
  return (
    <ol className="coach-plan">
      {PLAN.map((step, i) => (
        <li key={step.icon}>
          <span className="coach-plan__icon" aria-hidden="true">
            <Icon name={step.icon} size={18} />
            <span className="coach-plan__num">{i + 1}</span>
          </span>
          <strong>{step.title()}</strong>
          <p>{step.body()}</p>
        </li>
      ))}
    </ol>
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
    <div className="coach-brief">
      <span className="coach-orb" aria-hidden="true">
        <Icon name="sparkle" size={28} />
      </span>
      <h3 className="coach-brief__title">
        {job ? m.coach_brief_for({ title: job.title }) : m.coach_brief()}
      </h3>
      {where && <p className="coach-brief__where">{where}</p>}

      <ul className="coach-facts">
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

      <CoachPlan />

      {job && job.keywords.length > 0 && (
        <div className="coach-brief__skills">
          <p className="coach-label">{m.coach_asks_for()}</p>
          <ul className="coach-chips">
            {job.keywords.map((kw) => (
              <li key={kw}>{kw}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="coach-brief__note">{m.coach_brief_note()}</p>
      <p className="coach-brief__note">{m.coach_brief_ai()}</p>
    </div>
  );
}

/** A section's number, which becomes a tick once that part is filled in. */
function StepMark({ n, done }: { n: number; done: boolean }) {
  return (
    <span
      className={cx('coach-mark', done && 'coach-mark--done')}
      aria-hidden="true"
    >
      {done ? <Icon name="check" size={12} /> : n}
    </span>
  );
}

function WhereDidThisHappen({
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
    <fieldset className="coach-where" aria-describedby={`${name}-hint`}>
      <legend className="coach-part__head">
        <StepMark n={2} done={value !== undefined} />
        <span className="coach-part__title">{m.coach_where_title()}</span>
      </legend>
      <p id={`${name}-hint`} className="coach-where__hint">
        {m.coach_where_hint()}
      </p>
      <div className="coach-where__roles">
        {roles.map((role) => {
          const on = chosen.includes(role.role_key);
          return (
            <label
              key={role.role_key}
              className={cx('coach-role', on && 'coach-role--on')}
            >
              <input
                type="checkbox"
                aria-label={roleLabel(role)}
                checked={on}
                onChange={() => toggleRole(role.role_key)}
              />
              <span className="coach-role__check" aria-hidden="true">
                <Icon name="check" size={12} />
              </span>
              <span className="coach-role__title">{role.title}</span>
              <span className="coach-role__sub">
                {role.company} · {years(role)}
              </span>
            </label>
          );
        })}
      </div>
      <p className="coach-where__or">{m.coach_where_or()}</p>
      <div className="coach-where__else">
        {ELSEWHERE.map((option) => {
          const on = value?.kind === option.kind;
          return (
            <label
              key={option.kind}
              className={cx('coach-pill', on && 'coach-pill--on')}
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
        className="coach-cta"
        onClick={() => {
          setBackwards(false);
          setStarted(true);
        }}
      >
        {cursor > 0 ? m.coach_resume() : m.coach_start()}
        <Icon name="arrow_forward" size={18} />
      </Button>
    ) : view === 'ask' ? (
      <>
        <Button variant="ghost" onClick={back}>
          <Icon name="arrow_back" size={16} />
          {m.common_back()}
        </Button>
        <span className="coach-footer__status" aria-live="polite">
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
          <Icon name={last ? 'auto_fix' : 'arrow_forward'} size={16} />
        </Button>
      </>
    ) : view === 'leaving' ? (
      <>
        <Button variant="secondary" onClick={onClose}>
          {m.coach_leave()}
        </Button>
        <Button onClick={() => setLeaving(false)}>{m.coach_keep()}</Button>
      </>
    ) : view === 'error' ? (
      <>
        <Button
          variant={run.canRetry ? 'secondary' : 'primary'}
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

  const width = view === 'ask' ? 'ask' : view === 'brief' ? 'brief' : 'narrow';

  return (
    <Dialog
      open={open}
      onClose={requestClose}
      title={
        <span className="coach-title">
          <span className="coach-title__orb" aria-hidden="true">
            <Icon name="sparkle" size={14} />
          </span>
          {m.coach_title()}
          {run.job && view === 'ask' && (
            <span className="coach-title__role">{run.job.title}</span>
          )}
        </span>
      }
      size="wide"
      closable={view !== 'writing' && view !== 'loading'}
      className={cx('coach-dialog', `coach-dialog--${width}`)}
      footer={footer}
    >
      <AutoHeight>
        <div
          key={view === 'ask' ? `ask-${cursor}` : view}
          className={cx('coach-stage', backwards && 'coach-stage--back')}
        >
          {view === 'loading' && (
            <div className="coach-center" aria-live="polite">
              <Loader variant="thinking" size="lg" decorative />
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
            <div className="coach-q">
              <div className="coach-q__top">
                <span className="coach-q__count">
                  {questionLabel(cursor, total)}
                </span>
                <div className="coach-progress" aria-hidden="true">
                  {questions.map((q, i) => (
                    <span
                      key={q.requirement_id}
                      className={cx(
                        'coach-progress__seg',
                        i < cursor && 'coach-progress__seg--done',
                        i === cursor && 'coach-progress__seg--on',
                      )}
                    />
                  ))}
                </div>
              </div>

              <div className="coach-q__body">
                <div className="coach-ask">
                  <p className="coach-ask__req">
                    <Badge
                      tone={
                        question.priority === 'must_have'
                          ? 'warning'
                          : 'neutral'
                      }
                    >
                      {question.priority === 'must_have'
                        ? m.coach_must_have()
                        : m.coach_nice_to_have()}
                    </Badge>
                    <span>{question.requirement}</span>
                  </p>
                  <p className="coach-q__text" aria-live="polite">
                    {question.question}
                  </p>
                </div>

                <section className="coach-part">
                  <div className="coach-part__head">
                    <StepMark n={1} done={trimmed.length > 0} />
                    <h4 className="coach-part__title">
                      {m.coach_your_answer()}
                    </h4>
                    <button
                      type="button"
                      className="coach-tips__toggle"
                      aria-expanded={showTips}
                      onClick={() => setShowTips((s) => !s)}
                    >
                      <Icon name="lightbulb" size={14} />
                      {m.coach_tips()}
                    </button>
                  </div>
                  {showTips && (
                    <ul className="coach-tips__list">
                      {tips.map((tip) => (
                        <li key={tip.id}>
                          <Icon name="check" size={14} />
                          <span>{ruleStatement(tip)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Textarea
                    ref={box}
                    className="coach-answer__box"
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
                    className={cx(
                      'coach-answer__nudge',
                      nudge?.good && 'coach-answer__nudge--good',
                    )}
                  >
                    {nudge && (
                      <>
                        <Icon
                          name={nudge.good ? 'check' : 'lightbulb'}
                          size={14}
                        />
                        {nudge.text}
                      </>
                    )}
                  </p>
                </section>

                {asksWhere && (
                  <section className="coach-part">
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
            <div className="coach-center">
              <span className="coach-orb coach-orb--quiet" aria-hidden="true">
                <Icon name="forum" size={24} />
              </span>
              <h3 className="coach-brief__title">{m.coach_leave_title()}</h3>
              <p>{m.coach_leave_text()}</p>
            </div>
          )}

          {view === 'writing' && (
            <div className="coach-center" aria-live="polite">
              <div className="coach-draft" aria-hidden="true">
                {[34, 22, 0, 92, 100, 84, 0, 96, 88, 70].map((w, i) => (
                  <span key={i} style={{ width: `${w}%` }} />
                ))}
              </div>
              <p>
                <strong>{m.tailor_writing()}</strong>
              </p>
              <p className="coach-center__sub">
                {m.coach_writing_sub({ count: total })}
              </p>
            </div>
          )}

          {view === 'error' && (
            <div className="coach-center" role="alert">
              <p>
                <strong>{m.crash_title()}</strong>
              </p>
              <p className="coach-center__sub">{run.error}</p>
            </div>
          )}
        </div>
      </AutoHeight>
    </Dialog>
  );
}
