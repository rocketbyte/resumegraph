import { useLayoutEffect } from 'react';
import { m } from '../i18n/index.js';
import { Button } from '@/components/ui/button';
import { BrandMark } from '@/components/BrandMark';
import { themeController } from '@/lib/theme';
import { cn } from '@/lib/utils';

/** Where the launch is: working, failed, or at a guest limit. */
export type LaunchState = 'launching' | 'failed' | 'limit';

export interface LaunchScreenProps {
  state?: LaunchState;
  onRetry?: () => void;
  onCreateAccount?: () => void;
  onOpenResumes?: () => void;
}

const LINE =
  'block h-[0.45rem] w-full origin-left rounded-(--radius-full) bg-(--color-surface-3) motion-safe:animate-launch-write';

const MESSAGE =
  'grid max-w-[28rem] animate-guest-in justify-items-center gap-(--space-4) leading-[1.55] text-(--color-text-muted)';

/**
 * The brand, a page drafting itself, and one line — or the way on. Small and
 * dependency-light on purpose: `AppRoot` shows it the instant a landing-page
 * button is pressed, before the guest pages have even loaded.
 */
export function LaunchScreen({
  state = 'launching',
  onRetry,
  onCreateAccount,
  onOpenResumes,
}: LaunchScreenProps) {
  // Light from the first frame, continuing the landing page.
  useLayoutEffect(() => themeController.pin('light'), []);
  return (
    <main
      className="grid min-h-dvh place-content-center justify-items-center gap-(--space-5) bg-(--color-bg) bg-[radial-gradient(60rem_40rem_at_50%_0%,var(--color-accent-surface),transparent_70%)] px-(--space-4) py-(--space-6) text-center"
      aria-busy={state === 'launching'}
    >
      <div className="inline-flex items-center gap-(--space-2) text-(length:--text-lg) tracking-(--tracking-snug) [&_svg]:size-8">
        <BrandMark />
        <strong>{m.app_name()}</strong>
      </div>
      <div
        className="grid aspect-[8.5/11] w-[13rem] content-start gap-[0.6rem] rounded-lg bg-(--color-surface) px-[1.25rem] py-[1.5rem] shadow-[inset_0_0_0_1px_var(--color-border),var(--shadow-sm),var(--shadow-md)] motion-safe:animate-launch-float"
        aria-hidden="true"
      >
        <span
          className={cn(
            LINE,
            'mb-[0.2rem] h-[0.8rem] w-[60%] bg-(--color-accent)',
          )}
        />
        <span
          className={cn(
            LINE,
            'h-[2px] bg-(--color-accent-line) [animation-delay:0.15s]',
          )}
        />
        <span className={cn(LINE, '[animation-delay:0.3s]')} />
        <span className={cn(LINE, 'w-[70%] [animation-delay:0.45s]')} />
        <span className={cn(LINE, '[animation-delay:0.6s]')} />
        <span className={cn(LINE, 'w-[70%] [animation-delay:0.75s]')} />
      </div>
      {state === 'launching' && (
        <p className="text-(--color-text-muted)" role="status">
          {m.guest_launch_status()}
        </p>
      )}
      {state === 'failed' && (
        <div className={MESSAGE} role="alert">
          <p>{m.guest_launch_failed()}</p>
          <Button onClick={onRetry}>{m.common_try_again()}</Button>
        </div>
      )}
      {state === 'limit' && (
        <div className={MESSAGE} role="status">
          <p>{m.gate_account_required()}</p>
          <div className="flex flex-wrap justify-center gap-(--space-2)">
            <Button onClick={onCreateAccount}>{m.gate_create_account()}</Button>
            <Button variant="outline" onClick={onOpenResumes}>
              {m.guest_open_resumes()}
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}
