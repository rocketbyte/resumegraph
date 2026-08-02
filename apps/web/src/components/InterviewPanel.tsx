import { useEffect, useRef, useState } from 'react';
import type { AnswerAttribution, Question, RoleOption } from '@cvgs/core';
import type { AnsweredPair } from '../hooks/useRun.js';
import { Button, ChatBubble, Icon, Textarea } from '../ui/index.js';

export interface InterviewPanelProps {
  question: Question;
  /** 0-based index of the live question. */
  index: number;
  total: number;
  /** Questions already answered, oldest first — kept visible as the transcript. */
  answered: readonly AnsweredPair[];
  /** The role being interviewed for, shown in the coach header when known. */
  targetRole?: string;
  onAnswer(text: string, attribution?: AnswerAttribution): void;
}

/** How a question is labelled everywhere in the transcript. */
function questionLabel(index: number, total: number): string {
  return `Question ${index + 1} of ${total}`;
}

/** The choices that are not one of the candidate's own roles. */
const ELSEWHERE = [
  {
    kind: 'outside_work' as const,
    label: 'Outside work — a personal project, open source, volunteering',
  },
  {
    kind: 'role_not_in_record' as const,
    label: 'A job that is not in my record yet',
  },
  {
    kind: 'general' as const,
    label: 'Across my career — not one particular job',
  },
];

function roleLabel(role: RoleOption): string {
  return `${role.title} — ${role.company} (${role.start} – ${role.end})`;
}

/**
 * What the transcript says about where an already-answered question landed.
 *
 * Shown back rather than only collected, because a placement the candidate
 * cannot re-read is a placement they cannot notice was wrong — and this is the
 * one field in the interview whose mistakes end up in a record with no TTL.
 */
function placementSummary(pair: AnsweredPair): string | undefined {
  const attribution = pair.attribution;
  if (!attribution) return undefined;
  if (attribution.kind !== 'roles') {
    return ELSEWHERE.find((o) => o.kind === attribution.kind)?.label;
  }
  const byKey = new Map(
    (pair.question.role_options ?? []).map((role) => [role.role_key, role]),
  );
  const named = attribution.role_keys
    .map((key) => byKey.get(key))
    .filter((role): role is RoleOption => role !== undefined)
    .map((role) => `${role.title} at ${role.company}`);
  return named.length > 0 ? named.join('; ') : undefined;
}

/**
 * Where the answer happened.
 *
 * Nothing is pre-selected. A default here would be a guess wearing the
 * candidate's confirmation: they tab past it, and a fact nobody stated enters
 * the record that outlives every run. The cost of asking is one click on a
 * handful of questions; the cost of assuming is a resume that says they did
 * something at an employer where they did not.
 *
 * Multi-select on the roles, because "I did it at both" is an ordinary answer.
 * The three non-role choices are exclusive: each one means "not at any of
 * these", which cannot also mean "at that one".
 */
function WhereDidThisHappen({
  roles,
  value,
  onChange,
  describedBy,
}: {
  roles: readonly RoleOption[];
  value: AnswerAttribution | undefined;
  onChange(next: AnswerAttribution | undefined): void;
  describedBy: string;
}) {
  const chosen = value?.kind === 'roles' ? value.role_keys : [];

  function toggleRole(key: string) {
    const next = chosen.includes(key)
      ? chosen.filter((k) => k !== key)
      : [...chosen, key];
    onChange(next.length > 0 ? { kind: 'roles', role_keys: next } : undefined);
  }

  return (
    <fieldset className="interview__where" aria-describedby={describedBy}>
      <legend className="interview__where-legend">
        Where did you do this?
      </legend>
      <p id={describedBy} className="interview__where-hint">
        We put it under the job you name — and nowhere else.
      </p>
      {roles.map((role) => (
        <label key={role.role_key} className="interview__where-option">
          <input
            type="checkbox"
            checked={chosen.includes(role.role_key)}
            onChange={() => toggleRole(role.role_key)}
          />
          <span>{roleLabel(role)}</span>
        </label>
      ))}
      {ELSEWHERE.map((option) => (
        <label key={option.kind} className="interview__where-option">
          <input
            type="radio"
            name={`where-${describedBy}`}
            checked={value?.kind === option.kind}
            onChange={() => onChange({ kind: option.kind })}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </fieldset>
  );
}

/**
 * The interview, presented as a chat (web-stitch-redesign, #19).
 *
 * The questions are the STATIC array the create-run response returned; this
 * component only presents them. Nothing here calls a model — answering does not
 * hit the network at all until the final question, which submits every answer
 * in one batch.
 */
export function InterviewPanel({
  question,
  index,
  total,
  answered,
  targetRole,
  onAnswer,
}: InterviewPanelProps) {
  const [text, setText] = useState('');
  const [where, setWhere] = useState<AnswerAttribution | undefined>();
  const liveRef = useRef<HTMLDivElement>(null);
  const last = index + 1 >= total;
  /*
   * Defaulted rather than assumed. The field is new, and a client running
   * against a server that predates it — or a tab open across the deploy — must
   * finish its interview with no roles offered rather than crash on a missing
   * array. Absent reads as "nothing to place against", which is the same safe
   * state as a candidate with no career record.
   */
  const roles = question.role_options ?? [];
  /*
   * The question is only asked when there are roles to name. A candidate with no
   * career record has nothing to choose from, and offering them only "not at any
   * job" would be asking a question whose every answer is the same.
   */
  const asksWhere = roles.length > 0;
  const hasText = text.trim().length > 0;
  const placed = !asksWhere || where !== undefined;

  // Keep the live question in view as the transcript grows past the panel.
  // `scrollIntoView` is absent in jsdom and in older embedded webviews, so it
  // is called only when present rather than assumed.
  useEffect(() => {
    liveRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [index]);

  function next() {
    onAnswer(text.trim(), where);
    setText('');
    setWhere(undefined);
  }

  return (
    <section className="interview" aria-label="Interview">
      <header className="interview__head">
        <span className="interview__avatar" aria-hidden="true">
          <Icon name="sparkle" size={28} />
        </span>
        <h2 className="interview__coach">Interview coach</h2>
        <p className="interview__subtitle">
          {targetRole
            ? `Filling the gaps for ${targetRole}`
            : 'Filling the gaps your resume did not prove'}
        </p>
      </header>

      <div className="interview__transcript" aria-live="polite">
        {answered.map((pair) => (
          <div key={pair.question.requirement_id} className="interview__turn">
            <ChatBubble
              author="coach"
              label={questionLabel(pair.index, total)}
              meta={pair.question.requirement}
            >
              {pair.question.question}
            </ChatBubble>
            <ChatBubble
              author="candidate"
              label="Your answer"
              meta={placementSummary(pair)}
            >
              {pair.answer}
            </ChatBubble>
          </div>
        ))}

        <div className="interview__turn" ref={liveRef}>
          <ChatBubble
            author="coach"
            label={questionLabel(index, total)}
            meta={question.requirement}
          >
            {question.question}
          </ChatBubble>
        </div>
      </div>

      <div className="interview__composer">
        <Textarea
          aria-label={`Your answer to ${questionLabel(index, total)}`}
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Answer in your own words — how you actually did this…"
        />
        {asksWhere && (
          <WhereDidThisHappen
            roles={roles}
            value={where}
            onChange={setWhere}
            describedBy={`where-hint-${question.requirement_id}`}
          />
        )}
        <div className="interview__composer-actions">
          {/*
            The position is NOT repeated here — the live question's bubble sits
            directly above this composer and already carries it. Repeating it
            would make a screen reader announce the same number twice.
          */}
          <p className="interview__counter">
            {total - index - 1 > 0
              ? `${total - index - 1} more after this`
              : 'Last question'}
          </p>
          <Button disabled={!hasText || !placed} onClick={next}>
            {last ? 'Generate resume' : 'Send answer'}
            <Icon name={last ? 'auto_fix' : 'send'} size={18} />
          </Button>
        </div>
      </div>
    </section>
  );
}
