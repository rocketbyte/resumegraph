import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  IconArrowLeft,
  IconBulb,
  IconCheck,
  IconPlus,
} from '@tabler/icons-react';
import type { AnswerAttribution, RoleOption } from '@resumegraph/core';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { UseRun } from '../../hooks/useRun.js';
import { m } from '../../i18n/index.js';
import {
  ELSEWHERE,
  questionLabel,
  roleLabel,
  years,
} from '../tailor/InterviewDialog.js';
import { Scene, SceneCard, SceneLinks } from './Scene.js';

/**
 * The run's questions, one per screen (#152): the same questions, the same
 * attribution and the same single batch at the end as the interview dialog —
 * no model is called here. The question is the heading; where it happened and
 * the answer share one card; skipping is as easy as answering.
 */
export function CoachingStep({ run }: { run: UseRun }) {
  const { questions, cursor, currentQuestion: question, given } = run;
  const total = questions.length;
  const last = cursor + 1 >= total;
  const [text, setText] = useState('');
  const [where, setWhere] = useState<AnswerAttribution | undefined>();
  const box = useRef<HTMLTextAreaElement>(null);

  /* Each question shows the answer already given to it, if the candidate came back. */
  const requirementId = question?.requirement_id;
  useLayoutEffect(() => {
    if (!requirementId) return;
    setText(given[requirementId]?.answer ?? '');
    setWhere(given[requirementId]?.attribution);
    // Only when the question changes: `given` updating must not reset typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requirementId]);

  useEffect(() => {
    window.scrollTo?.({ top: 0 });
  }, [cursor]);

  if (!question) return null;
  const roles = question.role_options ?? [];
  const asksWhere = roles.length > 0;
  const trimmed = text.trim();
  const ready = trimmed.length > 0 && (!asksWhere || where !== undefined);

  function next() {
    if (ready) run.answer(trimmed, where);
  }

  return (
    <Scene
      key={question.requirement_id}
      width="medium"
      compact
      eyebrow={
        <p className="text-sm font-semibold text-(--color-accent)">
          {questionLabel(cursor, total)}
        </p>
      }
      title={question.question}
      lede={m.wiz_question_asks({ requirement: question.requirement })}
      actions={
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              variant="outline"
              size="lg"
              className="h-13 bg-card text-base"
              onClick={run.skip}
            >
              {m.wiz_no_experience()}
            </Button>
            <Button
              size="lg"
              className="h-13 text-base"
              disabled={!ready}
              onClick={next}
            >
              {last ? m.wiz_write_resume() : m.coach_next()}
            </Button>
          </div>
          {cursor > 0 && (
            <SceneLinks>
              <Button
                variant="link"
                className="h-auto p-0 text-(--color-text-muted)"
                onClick={run.back}
              >
                <IconArrowLeft />
                {m.common_back()}
              </Button>
            </SceneLinks>
          )}
        </>
      }
    >
      <SceneCard className="gap-5 p-6 max-sm:p-4">
        {asksWhere && (
          <Where
            roles={roles}
            value={where}
            onChange={setWhere}
            name={`where-${question.requirement_id}`}
          />
        )}

        <div className="flex flex-col gap-2">
          <label
            htmlFor={`answer-${question.requirement_id}`}
            className="text-[0.9375rem] font-semibold"
          >
            {m.coach_your_answer()}
          </label>
          <Textarea
            ref={box}
            id={`answer-${question.requirement_id}`}
            className="h-24 resize-none overflow-y-auto rounded-lg text-[0.9375rem] leading-relaxed field-sizing-fixed"
            aria-label={m.coach_answer_label({
              question: questionLabel(cursor, total),
            })}
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                next();
              }
            }}
            placeholder={m.coach_placeholder()}
          />
          <p
            className={cn(
              '-mb-2 flex min-h-5 items-center gap-1.5 text-[0.8125rem] text-(--color-text-subtle)',
              /\d/.test(trimmed) && 'text-(--color-success-ink)',
            )}
          >
            {trimmed &&
              (/\d/.test(trimmed) ? (
                <>
                  <IconCheck size={14} aria-hidden="true" />
                  {m.coach_nudge_good()}
                </>
              ) : trimmed.length > 60 ? (
                <>
                  <IconBulb size={14} aria-hidden="true" />
                  {m.coach_nudge_number()}
                </>
              ) : null)}
          </p>
        </div>
      </SceneCard>
    </Scene>
  );
}

/**
 * Where it happened: the resume's jobs as tiles, toggled like checkboxes so one
 * answer can name several, and "Somewhere else" for work outside them. Nothing
 * is preselected — an answer filed under the wrong employer becomes a false
 * line on the resume.
 */
function Where({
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
  const [opened, setOpened] = useState(false);
  const elsewhere = opened || (value !== undefined && value.kind !== 'roles');

  function toggleRole(key: string) {
    const next = chosen.includes(key)
      ? chosen.filter((k) => k !== key)
      : [...chosen, key];
    setOpened(false);
    onChange(next.length > 0 ? { kind: 'roles', role_keys: next } : undefined);
  }

  function toggleElsewhere() {
    const open = !elsewhere;
    setOpened(open);
    if (open ? value?.kind === 'roles' : value !== undefined)
      onChange(undefined);
  }

  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0">
      <legend className="mb-2 p-0 text-[0.9375rem] font-semibold">
        {m.coach_where_title()}
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {roles.map((role) => (
          <Tile
            key={role.role_key}
            on={chosen.includes(role.role_key)}
            title={role.company || role.title}
            detail={`${role.company ? `${role.title} · ` : ''}${years(role)}`}
            label={roleLabel(role)}
            onToggle={() => toggleRole(role.role_key)}
          />
        ))}
        <Tile
          on={elsewhere}
          title={m.wiz_where_else()}
          detail={m.wiz_where_else_hint()}
          label={m.wiz_where_else()}
          onToggle={toggleElsewhere}
          plus
        />
      </div>
      {elsewhere && (
        <div
          role="radiogroup"
          aria-label={m.wiz_where_else()}
          className="flex flex-wrap gap-2"
        >
          {ELSEWHERE.map((option) => {
            const on = value?.kind === option.kind;
            return (
              <label
                key={option.kind}
                title={option.detail()}
                className={cn(
                  'relative inline-flex cursor-pointer items-center rounded-full border bg-card px-3.5 py-1.5 text-sm text-(--color-text-muted) transition-colors hover:border-(--color-border-hover) hover:text-(--color-text) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--color-focus-ring)',
                  on &&
                    'border-(--color-accent) bg-(--color-accent-surface) text-(--color-accent-ink) hover:border-(--color-accent) hover:text-(--color-accent-ink)',
                )}
              >
                <input
                  type="radio"
                  name={name}
                  className="sr-only"
                  aria-label={`${option.label()} — ${option.detail()}`}
                  checked={on}
                  onChange={() => onChange({ kind: option.kind })}
                />
                {option.label()}
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}

function Tile({
  on,
  title,
  detail,
  label,
  onToggle,
  plus = false,
}: {
  on: boolean;
  title: string;
  detail: string;
  label: string;
  onToggle(): void;
  plus?: boolean;
}) {
  return (
    <label
      className={cn(
        'flex min-w-0 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 transition-colors duration-(--dur-fast) hover:border-(--color-border-hover) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--color-focus-ring)',
        on &&
          'border-(--color-accent) bg-(--color-accent-surface) hover:border-(--color-accent)',
      )}
    >
      <input
        type="checkbox"
        className="sr-only"
        aria-label={label}
        checked={on}
        onChange={onToggle}
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[0.9375rem] font-semibold">{title}</span>
        <span className="truncate text-[0.8125rem] text-(--color-text-muted)">
          {detail}
        </span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'grid size-5 shrink-0 place-items-center rounded-md border-[1.5px] border-(--color-border-strong) text-transparent',
          plus && 'rounded-full',
          on &&
            'border-(--color-accent) bg-(--color-accent) text-(--color-on-accent)',
        )}
      >
        {plus && !on ? (
          <IconPlus size={12} className="text-(--color-text-muted)" />
        ) : (
          <IconCheck size={12} stroke={3} />
        )}
      </span>
    </label>
  );
}
