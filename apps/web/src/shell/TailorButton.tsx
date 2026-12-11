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
 * The one action the product exists for, floating in the corner of every
 * workspace on a phone (#138), where the rail is a drawer. A wide screen has
 * it at the head of the rail instead (#170), so there is one way in, not two.
 * Below `sm` the icon alone, where the label would cover the content.
 */
export function TailorButton({ className }: { className?: string }) {
  return (
    <Link
      to={TAILOR_PATH}
      aria-label={m.nav_tailor_label()}
      title={m.nav_tailor_label()}
      className={cn(
        'fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 inline-flex size-14 items-center justify-center gap-2 rounded-full bg-(image:--gradient-ai) text-sm font-semibold text-white no-underline shadow-[0_12px_28px_-10px_oklch(0.45_0.18_275/0.6)] transition-[filter,transform] duration-(--dur-base) ease-(--ease-spring) hover:-translate-y-0.5 active:scale-95 hover:text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring) motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:right-6 sm:bottom-6 sm:h-12 sm:w-auto sm:px-5 print:hidden [&_svg]:size-5',
        'md:hidden [body:has([data-tailors])_&]:hidden',
        className,
      )}
    >
      <IconSparkles aria-hidden="true" />
      <span className="max-sm:sr-only">{m.nav_tailor_action()}</span>
    </Link>
  );
}
