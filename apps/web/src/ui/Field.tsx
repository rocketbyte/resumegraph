import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { Input as ShadInput } from '@/components/ui/input';
import { Textarea as ShadTextarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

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
    <div className={cn('grid gap-2', className)}>
      {labelAction ? (
        <div className="flex items-center justify-between gap-2">
          <label className="text-sm font-medium leading-none" htmlFor={id}>
            {label}
          </label>
          {labelAction}
        </div>
      ) : (
        <label className="text-sm font-medium leading-none" htmlFor={id}>
          {label}
        </label>
      )}
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && (
        <span id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className="text-xs text-destructive" role="alert">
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
    <ShadInput
      ref={ref}
      className={className}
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
      <ShadTextarea
        ref={ref}
        className={className}
        aria-invalid={invalid || undefined}
        {...rest}
      />
    );
  },
);
