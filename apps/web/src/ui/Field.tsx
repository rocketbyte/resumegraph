import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { cx } from './cx.js';

export interface FieldProps {
  label: ReactNode;
  /**
   * A control that belongs to the label's row rather than to the field — the
   * classic "Forgot password?" beside a password label.
   *
   * Rendered as a SIBLING of the `<label>`, never inside it: an element inside
   * the label becomes part of the control's accessible name, so a password box
   * would answer to "Password Forgot password?" and a click on the link would
   * also focus the input.
   */
  labelAction?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** Renders the control; receives ids to wire aria-* correctly. */
  children: (ids: {
    id: string;
    describedBy?: string;
    invalid: boolean;
  }) => ReactNode;
  className?: string;
}

/** Labelled form group that wires aria-describedby / aria-invalid to its control. */
export function Field({
  label,
  labelAction,
  hint,
  error,
  children,
  className,
}: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cx('ui-field', className)}>
      {labelAction ? (
        <div className="ui-field__label-row">
          <label className="ui-field__label" htmlFor={id}>
            {label}
          </label>
          {labelAction}
        </div>
      ) : (
        <label className="ui-field__label" htmlFor={id}>
          {label}
        </label>
      )}
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && (
        <span id={hintId} className="ui-field__hint">
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className="ui-field__error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

/** Token-styled text input. */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid, className, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cx('ui-input', invalid && 'ui-input--invalid', className)}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  );
});

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

/** Token-styled multiline input. */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ invalid, className, ...rest }, ref) {
    return (
      <textarea
        ref={ref}
        className={cx(
          'ui-textarea',
          invalid && 'ui-textarea--invalid',
          className,
        )}
        aria-invalid={invalid || undefined}
        {...rest}
      />
    );
  },
);
