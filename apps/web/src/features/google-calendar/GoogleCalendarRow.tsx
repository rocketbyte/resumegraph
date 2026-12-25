import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { SettingsRow } from '../../routes/SettingsSection.js';
import { m } from '../../i18n/index.js';
import { relativeTime } from '../../relativeTime.js';
import { useGoogleCalendar } from './googleCalendar.js';
import { useBusy } from './useBusy.js';

/** Google Calendar in Settings: its state, and the way to disconnect. */
export function GoogleCalendarRow() {
  const { status, connect, disconnect } = useGoogleCalendar();
  const [busy, run] = useBusy();
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!status || status.state === 'unavailable') return null;

  const linked = status.state !== 'disconnected';
  const synced = linked ? relativeTime(status.last_synced_at) : null;
  const detail = !linked
    ? m.gcal_offer_body()
    : status.state === 'needs_reconnect'
      ? m.gcal_broken_body({ name: status.calendar_name })
      : [status.calendar_name, synced && m.gcal_synced({ when: synced })]
          .filter(Boolean)
          .join(' · ');

  const end = () =>
    run(async () => {
      setFailed(false);
      try {
        await disconnect();
        setConfirming(false);
      } catch {
        setFailed(true);
      }
    });

  return (
    <>
      <SettingsRow label={m.gcal_name()} detail={detail}>
        <div className="flex flex-wrap gap-2">
          {status.state !== 'connected' && (
            <Button
              variant="outline"
              size="sm"
              loading={busy}
              onClick={() => void run(connect)}
            >
              {linked ? m.gcal_reconnect() : m.gcal_connect()}
            </Button>
          )}
          {linked && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFailed(false);
                setConfirming(true);
              }}
            >
              {m.gcal_disconnect()}
            </Button>
          )}
        </div>
      </SettingsRow>
      <AlertDialog
        open={confirming}
        onOpenChange={(next) => {
          if (!next && !busy) setConfirming(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{m.gcal_disconnect_title()}</AlertDialogTitle>
            <AlertDialogDescription>
              {m.gcal_disconnect_body()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {failed && (
            <p role="alert" className="text-sm text-destructive">
              {m.gcal_disconnect_failed()}
            </p>
          )}
          <AlertDialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              {m.common_cancel()}
            </Button>
            <Button
              variant="destructive"
              loading={busy}
              onClick={() => void end()}
            >
              {m.gcal_disconnect()}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
