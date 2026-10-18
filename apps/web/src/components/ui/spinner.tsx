import { cn } from '@/lib/utils';
import { IconLoader } from '@tabler/icons-react';

/**
 * A spinning glyph. Decorative beside words that already say what is
 * happening; give it a `label` when it is the only sign of progress, and it is
 * announced as a status in the reader's language.
 */
function Spinner({
  className,
  label,
  ...props
}: React.ComponentProps<'svg'> & { label?: string }) {
  return (
    <IconLoader
      data-slot="spinner"
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn('size-4 animate-spin', className)}
      {...props}
    />
  );
}

export { Spinner };
