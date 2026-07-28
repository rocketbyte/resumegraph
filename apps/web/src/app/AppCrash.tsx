import { Alert, Button } from '../ui/index.js';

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
    <div className="app-loading">
      <Alert tone="danger">
        <strong>Something went wrong.</strong> The page hit an unexpected error.
        We&rsquo;ve been notified.
      </Alert>
      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
        <Button onClick={onRetry}>Try again</Button>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Reload the page
        </Button>
      </div>
    </div>
  );
}
