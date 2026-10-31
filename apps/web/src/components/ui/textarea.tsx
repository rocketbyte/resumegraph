import * as React from 'react';
import { Field as FieldPrimitive } from '@base-ui/react/field';
import { cn } from '@/lib/utils';

/** A textarea that takes its id, label and description wiring from `Field`. */
function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <FieldPrimitive.Control
      render={<textarea />}
      data-slot="textarea"
      className={cn(
        'flex field-sizing-content min-h-16 w-full rounded-lg border border-border bg-card px-3 py-2 text-[16px] shadow-xs transition-[color,box-shadow,border-color] duration-200 hover:border-(--color-border-hover) outline-none placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40',
        className,
      )}
      {...(props as React.ComponentProps<typeof FieldPrimitive.Control>)}
    />
  );
}

export { Textarea };
