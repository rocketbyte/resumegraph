import { Icon, type IconName } from './Icon.js';
import { m } from '../i18n/index.js';
import { cn } from '@/lib/utils';

export interface StepItem {
  label: string;
  icon: IconName;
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
    <ol className="ui-stepper" aria-label={ariaLabel}>
      {steps.map((step, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        return (
          <li
            key={step.label}
            className={cn('ui-stepper__step', `ui-stepper__step--${state}`)}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className="ui-stepper__marker">
              <Icon name={state === 'done' ? 'check' : step.icon} size={18} />
            </span>
            <span className="ui-stepper__label">
              {step.label}
              <span className="ui-visually-hidden">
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
