import { Link } from 'react-router-dom';
import { IconSparkles } from '@tabler/icons-react';
import { cn } from '@/lib/utils';
import { m } from '../i18n/index.js';

const TAILOR_PATH = '/resumes/new';

/**
 * Where the button floats: the workspaces. Not on the landing page, and not
 * anywhere under a resume — the tailoring flow is where it leads, and the
 * editor and saved resume keep their own save bar and side panel there.
 */
export const showsTailorButton = (pathname: string): boolean =>
  pathname !== '/' && !/^\/resumes\/.+/.test(pathname);

/**
 * The one action the product exists for, at the end of the phone's top bar
 * (#138), where the rail is a drawer. A wide screen has it at the head of the
 * rail instead (#170), so there is one way in, not two. Outlined, so a
 * screen's own primary action stays the one solid button in view.
 */
export function TailorButton({ className }: { className?: string }) {
  return (
    <Link
      to={TAILOR_PATH}
      aria-label={m.nav_tailor_label()}
      title={m.nav_tailor_label()}
      className={cn(
        'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-(--radius-full) border border-(--color-border) bg-(--color-surface) px-3.5 text-sm font-semibold text-(--color-accent-ink) no-underline transition-colors duration-(--dur-fast) ease-(--ease-out) hover:bg-(--color-brand-weak) hover:text-(--color-accent-ink) active:bg-(--color-brand-weak) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring) print:hidden [&_svg]:size-4',
        'md:hidden [body:has([data-tailors])_&]:hidden',
        className,
      )}
    >
      <IconSparkles aria-hidden="true" />
      <span>{m.nav_tailor_action()}</span>
    </Link>
  );
}
