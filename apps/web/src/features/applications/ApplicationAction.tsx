import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IconLayoutKanban } from '@tabler/icons-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { m } from '../../i18n/index.js';
import { useLinksFor, useTrackRun } from './documentLinks.js';

/**
 * The application this resume was written for: open it, or start tracking it
 * (#125). Nothing at all outside the shell, where there is no tracker.
 */
export function ApplicationAction({ runId }: { runId: string }) {
  const [application] = useLinksFor('resume', runId);
  const trackRun = useTrackRun();
  const [busy, setBusy] = useState(false);
  if (application) {
    return (
      <Link
        to={`/applications/${encodeURIComponent(application.application_id)}`}
        className={buttonVariants({ variant: 'outline' })}
      >
        <IconLayoutKanban size={16} />
        {m.track_open_application()}
      </Link>
    );
  }
  if (!trackRun) return null;
  return (
    <Button
      variant="outline"
      loading={busy}
      onClick={() => {
        setBusy(true);
        void trackRun(runId).finally(() => setBusy(false));
      }}
    >
      <IconLayoutKanban size={16} />
      {m.track_this_application()}
    </Button>
  );
}
