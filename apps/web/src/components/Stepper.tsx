import { IconCheck, type Icon as TablerIcon } from '@tabler/icons-react';
import { m } from '../i18n/index.js';
import { cn } from '@/lib/utils';

export interface StepItem {
  label: string;
  icon: TablerIcon;
}

export interface StepperProps {
  steps: readonly StepItem[];
  /** 0-based index of the current step. Earlier steps read as complete. */
  current: number;
  'aria-label'?: string;
}

/**
 * The staged progress rail. Completed / current / pending are distinguished by
 * glyph and fill as well as color, so the state survives a monochrome render
 * and a color-vision deficiency.
 */
export function Stepper({
  steps,
  current,
  'aria-label': ariaLabel = m.common_progress(),
}: StepperProps) {
  return (
    <ol
      className="m-0 flex w-full max-w-[42rem] list-none items-center p-0"
      aria-label={ariaLabel}
    >
      {steps.map((step, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        const StepIcon = state === 'done' ? IconCheck : step.icon;
        return (
          <li
            key={step.label}
            className={cn(
              'flex flex-none items-center gap-(--space-2)',
              i > 0 &&
                "before:mx-(--space-4) before:block before:h-[2px] before:w-[clamp(2rem,8vw,6rem)] before:rounded-(--radius-full) before:bg-(--color-surface-4) before:content-[''] max-[30rem]:before:mx-(--space-2) max-[30rem]:before:w-[clamp(1rem,6vw,2rem)]",
              i > 0 && i <= current && 'before:bg-(--color-accent)',
              state === 'todo' && 'opacity-55',
            )}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span
              className={cn(
                'inline-flex size-9 flex-none items-center justify-center rounded-(--radius-full) border-2 border-(--color-border) bg-(--color-surface-3) text-(--color-text-muted)',
                state === 'done' &&
                  'border-(--color-accent-fixed) bg-(--color-accent-fixed) text-(--color-on-accent-fixed)',
                state === 'current' &&
                  'border-(--color-accent) bg-(--color-accent) text-(--color-on-accent) shadow-[0_0_0_4px_var(--color-accent-weak)]',
              )}
            >
              <StepIcon size={18} />
            </span>
            <span
              className={cn(
                'text-(length:--text-xs) font-semibold tracking-(--tracking-caps) whitespace-nowrap text-(--color-text-muted) uppercase',
                state === 'current'
                  ? 'text-(--color-accent)'
                  : 'max-[30rem]:sr-only',
              )}
            >
              {step.label}
              <span className="sr-only">
                {state === 'done'
                  ? m.step_completed()
                  : state === 'current'
                    ? m.step_current()
                    : m.step_upcoming()}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
