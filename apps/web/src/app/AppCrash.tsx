import { m } from '../i18n/index.js';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';

export interface AppCrashProps {
  /** Re-mounts the tree. The boundary supplies this. */
  onRetry: () => void;
}

/**
 * What the user sees when a rendering error escapes the tree.
 *
 * Deliberately says nothing about their work being safe, because from here we
 * cannot know: an unfinished run lives on the server, an unsubmitted answer does
 * not. It offers the two things that actually help — try again, or reload — and
 * no error text, which would be noise to them and is already on its way to us.
 */
export function AppCrash({ onRetry }: AppCrashProps) {
  return (
    <div className="min-h-[100vh] flex flex-col items-center justify-center">
      <Alert variant="destructive">
        <strong>{m.crash_title()}</strong> {m.crash_body()}
      </Alert>
      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
        <Button onClick={onRetry}>{m.crash_retry()}</Button>
        <Button variant="outline" onClick={() => window.location.reload()}>
          {m.crash_reload()}
        </Button>
      </div>
    </div>
  );
}
