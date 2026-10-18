import { useEffect, useId, useState, type FormEvent } from 'react';
import {
  zonedDateTime,
  zonedWallTimeToInstant,
  type NewReminder,
  type ReminderView,
} from '@resumegraph/core';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { useIsMobile } from '@/hooks/use-mobile';
import { m } from '../../i18n/index.js';
import { ChoiceSelect } from '../applications/ApplicationDrawer.js';
import { viewerZone } from '../interviews/rounds.js';

export interface ReminderSheetProps {
  open: boolean;
  /** Applications it can be for; none leaves it general. */
  applications: readonly { id: string; title: string; company: string }[];
  /** The one application given is the reminder's, not a choice. */
  fixed?: boolean;
  editing?: ReminderView;
  onClose: () => void;
  onSubmit: (reminder: NewReminder) => Promise<void>;
}

const todayKey = () => zonedDateTime(new Date(), viewerZone()).date;

/**
 * A reminder: a title and a day, with a time only when the owner gives one —
 * "follow up this week" never gets a time it was not set with.
 */
export function ReminderSheet({
  open,
  applications,
  fixed: isFixed = false,
  editing,
  onClose,
  onSubmit,
}: ReminderSheetProps) {
  const narrow = useIsMobile();
  const formId = useId();
  const fixed = isFixed ? applications[0] : undefined;
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayKey);
  const [timed, setTimed] = useState(false);
  const [time, setTime] = useState('09:00');
  const [application, setApplication] = useState('');
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(false);

  useEffect(() => {
    if (!open) return;
    const due = editing?.due;
    setTitle(editing?.title ?? '');
    if (due && 'at' in due) {
      const local = zonedDateTime(new Date(due.at), viewerZone());
      setDate(local.date);
      setTime(local.time);
      setTimed(true);
    } else {
      setDate(due?.date ?? todayKey());
      setTimed(false);
      setTime('09:00');
    }
    setApplication(editing?.application_id ?? fixed?.id ?? '');
    setChecked(false);
    setFailure(false);
  }, [open, editing, fixed?.id]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (!title.trim() || !date) return;
    const zone = viewerZone();
    setBusy(true);
    setFailure(false);
    try {
      await onSubmit({
        title: title.trim(),
        due: timed
          ? {
              at: zonedWallTimeToInstant(
                date,
                time,
                zone,
              ).instant.toISOString(),
              time_zone: zone,
            }
          : { date },
        time_zone: zone,
        ...(application && { application_id: application }),
      });
      onClose();
    } catch {
      setFailure(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
    >
      <SheetContent
        side={narrow ? 'bottom' : 'right'}
        closeLabel={m.common_close()}
        className="gap-0 p-0 data-[side=bottom]:max-h-[92dvh] data-[side=right]:w-full data-[side=right]:sm:max-w-md"
      >
        <SheetHeader className="border-b p-5 pr-12">
          <SheetTitle className="font-heading text-lg">
            {editing ? m.reminder_edit_title() : m.reminder_title()}
          </SheetTitle>
          <SheetDescription>
            {fixed
              ? m.track_close_lede({
                  title: fixed.title,
                  company: fixed.company,
                })
              : m.reminder_lede()}
          </SheetDescription>
        </SheetHeader>
        <form
          id={formId}
          noValidate
          onSubmit={submit}
          className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5"
        >
          {failure && (
            <Alert variant="destructive">
              <AlertDescription>{m.track_action_failed()}</AlertDescription>
            </Alert>
          )}
          <Field data-invalid={checked && !title.trim()}>
            <FieldLabel htmlFor={`${formId}-title`}>
              {m.reminder_what()}
            </FieldLabel>
            <Input
              id={`${formId}-title`}
              value={title}
              maxLength={200}
              autoFocus
              placeholder={m.reminder_what_placeholder()}
              aria-invalid={(checked && !title.trim()) || undefined}
              onChange={(e) => setTitle(e.target.value)}
            />
            {checked && !title.trim() && (
              <FieldError>{m.track_form_required()}</FieldError>
            )}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel htmlFor={`${formId}-date`}>
                {m.round_form_date()}
              </FieldLabel>
              <Input
                id={`${formId}-date`}
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </Field>
            {timed && (
              <Field>
                <FieldLabel htmlFor={`${formId}-time`}>
                  {m.round_form_time()}
                </FieldLabel>
                <Input
                  id={`${formId}-time`}
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </Field>
            )}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={timed} onCheckedChange={setTimed} />
            {m.reminder_at_time()}
          </label>
          {!fixed && applications.length > 0 && (
            <Field>
              <FieldLabel htmlFor={`${formId}-app`}>
                {m.reminder_for()}
              </FieldLabel>
              <ChoiceSelect
                id={`${formId}-app`}
                value={application}
                options={applications.map((a) => a.id)}
                label={(id) => {
                  const a = applications.find((x) => x.id === id);
                  return a ? `${a.title} — ${a.company}` : id;
                }}
                onChange={setApplication}
                emptyLabel={m.reminder_for_none()}
              />
            </Field>
          )}
        </form>
        <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {m.track_cancel()}
          </Button>
          <Button type="submit" form={formId} disabled={busy}>
            {editing ? m.track_form_save() : m.reminder_add()}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
