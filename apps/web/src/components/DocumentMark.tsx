import { cn } from '@/lib/utils';

/**
 * The product's mark as the wizard and the guest pages show it: a page with
 * three lines, in the accent.
 */
export function DocumentMark({ className }: { className?: string }) {
  return (
    <svg
      width="38"
      height="38"
      viewBox="0 0 28 28"
      aria-hidden="true"
      className={cn('shrink-0 text-(--color-accent)', className)}
    >
      <rect x="5" y="3" width="18" height="22" rx="3" fill="currentColor" />
      <rect x="9" y="9" width="10" height="2" rx="1" fill="#fff" />
      <rect x="9" y="13" width="10" height="2" rx="1" fill="#fff" />
      <rect x="9" y="17" width="6" height="2" rx="1" fill="#fff" />
    </svg>
  );
}
