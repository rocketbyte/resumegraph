import { useLayoutEffect } from 'react';
import { m } from '../i18n/index.js';
import './launch.css';
import { Button } from '@/components/ui/button';
import { BrandMark } from '@/components/BrandMark';
import { themeController } from '@/lib/theme';

/** Where the launch is: working, failed, or at a guest limit. */
export type LaunchState = 'launching' | 'failed' | 'limit';

export interface LaunchScreenProps {
  state?: LaunchState;
  onRetry?: () => void;
  onCreateAccount?: () => void;
  onOpenResumes?: () => void;
}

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
    <main className="launch" aria-busy={state === 'launching'}>
      <div className="launch__brand">
        <BrandMark />
        <strong>{m.app_name()}</strong>
      </div>
      <div className="launch__sheet" aria-hidden="true">
        <span className="launch__line launch__line--name" />
        <span className="launch__line launch__line--rule" />
        <span className="launch__line" />
        <span className="launch__line launch__line--short" />
        <span className="launch__line" />
        <span className="launch__line launch__line--short" />
      </div>
      {state === 'launching' && (
        <p className="launch__status" role="status">
          {m.guest_launch_status()}
        </p>
      )}
      {state === 'failed' && (
        <div className="launch__message" role="alert">
          <p>{m.guest_launch_failed()}</p>
          <Button onClick={onRetry}>{m.common_try_again()}</Button>
        </div>
      )}
      {state === 'limit' && (
        <div className="launch__message" role="status">
          <p>{m.gate_account_required()}</p>
          <div className="launch__actions">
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
