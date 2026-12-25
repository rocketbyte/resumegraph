import { IconBrandGoogle, IconRefresh } from '@tabler/icons-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { m } from '../../i18n/index.js';
import { relativeTime } from '../../relativeTime.js';
import { useGoogleCalendar, type CalendarNotice } from './googleCalendar.js';
import { useBusy } from './useBusy.js';

const NOTICES: Record<CalendarNotice, () => string> = {
  refused: m.gcal_refused,
  expired: m.gcal_expired,
  connect_failed: m.gcal_connect_failed,
  sync_failed: m.gcal_sync_failed,
};

/** The Google calendar on the Calendar page: offered, in step, or broken. */
export function GoogleCalendarBar() {
  const { status, syncing, notice, connect, sync } = useGoogleCalendar();
  const [busy, run] = useBusy();
  if (!status || status.state === 'unavailable') return null;

  const said = notice && (
    <p role="alert" className="text-(--color-danger)">
      {NOTICES[notice]()}
    </p>
  );

  if (status.state === 'needs_reconnect') {
    return (
      <Alert variant="warning">
        <AlertTitle>{m.gcal_broken_title()}</AlertTitle>
        <AlertDescription className="grid justify-items-start gap-3">
          <p>{m.gcal_broken_body({ name: status.calendar_name })}</p>
          {said}
          <Button size="sm" loading={busy} onClick={() => void run(connect)}>
            {m.gcal_reconnect()}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  const connected = status.state === 'connected';
  const synced = connected ? relativeTime(status.last_synced_at) : null;
  return (
    <section
      aria-label={m.gcal_name()}
      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border bg-card px-4 py-3 text-sm"
    >
      <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
        <IconBrandGoogle
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-(--color-text-muted)"
        />
        <div className="grid min-w-0 gap-0.5">
          <p className="font-medium wrap-anywhere">
            {connected ? status.calendar_name : m.gcal_offer_title()}
          </p>
          <p className="text-(--color-text-muted)" role="status">
            {!connected
              ? m.gcal_offer_body()
              : syncing
                ? m.gcal_syncing()
                : synced
                  ? m.gcal_synced({ when: synced })
                  : m.gcal_not_synced()}
          </p>
          {said}
        </div>
      </div>
      {connected ? (
        <Button
          size="sm"
          variant="outline"
          loading={syncing}
          onClick={() => void sync()}
        >
          {!syncing && <IconRefresh />}
          {m.gcal_sync_now()}
        </Button>
      ) : (
        <Button
          size="sm"
          variant="outline"
          loading={busy}
          onClick={() => void run(connect)}
        >
          {m.gcal_connect()}
        </Button>
      )}
    </section>
  );
}
