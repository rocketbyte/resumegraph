import type { ComponentType } from 'react';
import { IconCheck } from '@tabler/icons-react';
import type {
  AssessmentAnswer,
  AssessmentQuestion,
  QuestionKind,
} from '@resumegraph/core';
import { cn } from '@/lib/utils';

/**
 * How each kind of question is answered (#146). One component per
 * `QuestionKind`: adding text or code answers is one schema value and one
 * component here. Built on native inputs, so arrow keys, Space and form
 * semantics behave as every browser and screen reader expects.
 */
export interface AnswerProps {
  question: AssessmentQuestion;
  value: AssessmentAnswer;
  onChange: (value: AssessmentAnswer) => void;
  /** Names the group for assistive technology: the question's own id. */
  labelledBy: string;
}

const LETTERS = 'ABCDEFGHIJ';

const ROW =
  'group/option relative flex w-full cursor-pointer items-center gap-(--space-4) rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) px-(--space-4) py-(--space-4) text-left text-(length:--text-base) leading-snug transition-[border-color,background-color,box-shadow,transform] duration-(--dur-base) ease-(--ease-out) hover:border-(--color-border-hover) hover:bg-(--color-surface-2) has-checked:border-(--color-accent) has-checked:bg-(--color-accent-weak) has-checked:shadow-[0_0_0_1px_var(--color-accent)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--color-focus-ring) active:scale-[0.995] motion-reduce:transition-none motion-reduce:active:scale-100';

const MARK =
  'grid size-8 shrink-0 place-items-center rounded-(--radius-md) border border-(--color-border) bg-(--color-surface-2) text-(length:--text-sm) font-semibold text-(--color-text-muted) transition-colors duration-(--dur-base) group-has-checked/option:border-(--color-accent) group-has-checked/option:bg-(--color-accent) group-has-checked/option:text-white';

export function RadioAnswer({
  question,
  value,
  onChange,
  labelledBy,
}: AnswerProps) {
  const name = `q-${question.i}`;
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className="flex flex-col gap-(--space-3)"
    >
      {question.options.map((option, index) => (
        <label key={index} className={ROW}>
          <input
            type="radio"
            name={name}
            className="sr-only"
            checked={value === index}
            onChange={() => onChange(index)}
          />
          <span aria-hidden className={MARK}>
            {LETTERS[index] ?? index + 1}
          </span>
          <span className="min-w-0 flex-1">{option}</span>
        </label>
      ))}
    </div>
  );
}

export function CheckboxAnswer({
  question,
  value,
  onChange,
  labelledBy,
}: AnswerProps) {
  const chosen = Array.isArray(value) ? value : [];
  const toggle = (index: number) =>
    onChange(
      chosen.includes(index)
        ? chosen.filter((c) => c !== index)
        : [...chosen, index].sort((a, b) => a - b),
    );
  return (
    <div
      role="group"
      aria-labelledby={labelledBy}
      className="flex flex-col gap-(--space-3)"
    >
      {question.options.map((option, index) => (
        <label key={index} className={ROW}>
          <input
            type="checkbox"
            className="sr-only"
            checked={chosen.includes(index)}
            onChange={() => toggle(index)}
          />
          <span aria-hidden className={cn(MARK, 'rounded-(--radius-sm)')}>
            <IconCheck className="hidden size-4 group-has-checked/option:block" />
            <span className="group-has-checked/option:hidden">
              {LETTERS[index] ?? index + 1}
            </span>
          </span>
          <span className="min-w-0 flex-1">{option}</span>
        </label>
      ))}
    </div>
  );
}

export const ANSWER_COMPONENTS: Partial<
  Record<QuestionKind, ComponentType<AnswerProps>>
> = {
  single: RadioAnswer,
  multiple: CheckboxAnswer,
};
