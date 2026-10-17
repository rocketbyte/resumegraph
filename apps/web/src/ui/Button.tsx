import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Button as ShadButton } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { m } from '../i18n/index.js';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Busy: disabled, announced, and the leading icon becomes a spinner. */
  loading?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
}

const VARIANT = {
  primary: 'default',
  secondary: 'outline',
  ghost: 'ghost',
  danger: 'destructive',
} as const;

const SIZE = { sm: 'sm', md: 'default', lg: 'lg' } as const;

/**
 * The app's button, drawn by shadcn/ui (`web-redesign`, #123). Kept as an
 * adapter so every screen moves to the new look without changing its call
 * sites; new code may use `@/components/ui/button` directly.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      iconLeft,
      iconRight,
      disabled,
      children,
      type = 'button',
      ...rest
    },
    ref,
  ) {
    return (
      <ShadButton
        ref={ref}
        type={type}
        variant={VARIANT[variant]}
        size={SIZE[size]}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        data-variant={variant}
        {...rest}
      >
        {loading ? <Spinner aria-label={m.common_loading()} /> : iconLeft}
        {children}
        {!loading && iconRight}
      </ShadButton>
    );
  },
);
