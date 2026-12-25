import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { IconExternalLink } from '@tabler/icons-react';
import {
  InterviewFormatSchema,
  InterviewKindSchema,
  isValidTimeZone,
  zonedDateTime,
  zonedWallTimeToInstant,
  type InterviewFormat,
  type InterviewKind,
  type InterviewRoundView,
  type NewInterviewRound,
} from '@resumegraph/core';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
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
import { cn } from '@/lib/utils';
import {
  FORM_SHEET,
  FORM_SHEET_BODY,
  FORM_SHEET_FOOTER,
  FORM_SHEET_HEADER,
  FORM_SHEET_TITLE,
} from '@/components/form-sheet';
import { Textarea } from '@/components/ui/textarea';
import { useIsMobile } from '@/hooks/use-mobile';
import { activeZone, m } from '../../i18n/index.js';
import { ChoiceSelect } from '../applications/ApplicationDrawer.js';
import {
  formatLabel,
  kindLabel,
  knownZones,
  roundWhen,
  timeOf,
} from './rounds.js';

export interface RoundTarget {
  id: string;
  title: string;
  company: string;
}

export interface ScheduleRoundSheetProps {
  open: boolean;
  /** The applications to choose from; one entry fixes it. */
  applications: readonly RoundTarget[];
  /** A round to edit; absent to schedule a new one. */
  editing?: InterviewRoundView;
  /** A day and time chosen on the calendar. */
  prefill?: { date: string; time: string };
  onClose: () => void;
  /** `applicationId` is empty for an edited round left without one. */
  onSubmit: (applicationId: string, round: NewInterviewRound) => Promise<void>;
}

interface Form {
  application: string;
  kind: InterviewKind;
  title: string;
  date: string;
  time: string;
  zone: string;
  duration: string;
  format: InterviewFormat | '';
  location: string;
  meeting_url: string;
  prep_notes: string;
}

/** The next full hour as that zone's clocks read it. */
function nextHour(zone: string) {
  const { date, time } = zonedDateTime(new Date(Date.now() + 3_600_000), zone);
  return { date, time: `${time.slice(0, 2)}:00` };
}

function formFrom(
  editing: InterviewRoundView | undefined,
  prefill: { date: string; time: string } | undefined,
  application: string,
): Form {
  const zone = editing?.time_zone ?? activeZone();
  const when = editing
    ? zonedDateTime(new Date(editing.starts_at), zone)
    : (prefill ?? nextHour(zone));
  return {
    application: editing ? (editing.application_id ?? '') : application,
    kind: editing?.kind ?? 'technical',
    title: editing?.title ?? '',
    date: when.date,
    time: when.time,
    zone,
    duration: String(editing?.duration_minutes ?? (editing ? '' : 60)),
    format: editing?.format ?? '',
    location: editing?.location ?? '',
    meeting_url: editing?.meeting_url ?? '',
    prep_notes: editing?.prep_notes ?? '',
  };
}

const isHttps = (value: string) => {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * Schedule or edit a round: a time in the zone it was arranged in, what kind
 * of round, and where. No field for who is interviewing.
 */
export function ScheduleRoundSheet({
  open,
  applications,
  editing,
  prefill,
  onClose,
  onSubmit,
}: ScheduleRoundSheetProps) {
  const narrow = useIsMobile();
  const formId = useId();
  const zonesId = `${formId}-zones`;
  const zones = useMemo(knownZones, []);
  /* An event added from Google may stay without an application (#177), so its
     one is always a choice and never filled in. */
  const unattached = Boolean(editing && !editing.application_id);
  const managed = editing?.google?.managed ?? false;
  const only =
    applications.length === 1 && !unattached ? applications[0]?.id : undefined;
  const [form, setForm] = useState<Form>(() =>
    formFrom(editing, prefill, only ?? ''),
  );
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(formFrom(editing, prefill, only ?? ''));
    setFailure(false);
    setChecked(false);
  }, [open, editing, prefill, only]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  /* Not only the listed ones: Google sends names browsers list differently. */
  const zoneValid = isValidTimeZone(form.zone);
  const resolved =
    form.date && form.time && zoneValid
      ? zonedWallTimeToInstant(form.date, form.time, form.zone)
      : null;
  const takeHome = form.kind === 'take_home';
  const errors = {
    application:
      !form.application && !unattached ? m.track_form_required() : undefined,
    when: !resolved ? m.round_form_when_invalid() : undefined,
    meeting_url:
      form.meeting_url.trim() && !isHttps(form.meeting_url.trim())
        ? m.round_form_https()
        : undefined,
  };
  const valid = !Object.values(errors).some(Boolean);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (!valid || !resolved) return;
    /* Fields left as they were keep what the event holds, which the form can
       round: Google's events may be longer than it allows. */
    const before = editing && formFrom(editing, undefined, '');
    const kept = (...keys: (keyof Form)[]) =>
      before && keys.every((key) => form[key] === before[key]);
    const duration = kept('duration')
      ? editing?.duration_minutes
      : Math.min(Number(form.duration), 720);
    setBusy(true);
    setFailure(false);
    try {
      await onSubmit(form.application, {
        kind: form.kind,
        starts_at:
          editing && kept('date', 'time', 'zone')
            ? editing.starts_at
            : resolved.instant.toISOString(),
        time_zone: form.zone,
        ...(form.title.trim() && { title: form.title.trim() }),
        ...((!takeHome || managed) &&
          duration &&
          (duration >= 5 || kept('duration')) && {
            duration_minutes: duration,
          }),
        ...(form.format && { format: form.format }),
        ...(form.location.trim() && { location: form.location.trim() }),
        ...(form.meeting_url.trim() && {
          meeting_url: form.meeting_url.trim(),
        }),
        ...(form.prep_notes.trim() && { prep_notes: form.prep_notes }),
      });
      onClose();
    } catch {
      setFailure(true);
    } finally {
      setBusy(false);
    }
  }

  const fixed = applications.find((a) => a.id === form.application);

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
        className={cn(FORM_SHEET, 'data-[side=right]:sm:max-w-lg')}
      >
        <SheetHeader className={FORM_SHEET_HEADER}>
          <SheetTitle className={FORM_SHEET_TITLE}>
            {editing ? m.round_form_edit_title() : m.round_form_title()}
          </SheetTitle>
          <SheetDescription>
            {only && fixed
              ? m.track_close_lede({
                  title: fixed.title,
                  company: fixed.company,
                })
              : unattached
                ? m.round_form_unattached_lede()
                : m.round_form_lede()}
          </SheetDescription>
        </SheetHeader>

        <form
          id={formId}
          noValidate
          onSubmit={submit}
          className={FORM_SHEET_BODY}
        >
          {failure && (
            <Alert variant="destructive">
              <AlertDescription>{m.track_action_failed()}</AlertDescription>
            </Alert>
          )}

          {!only && (!editing || unattached) && (
            <Field data-invalid={checked && Boolean(errors.application)}>
              <FieldLabel htmlFor={`${formId}-app`}>
                {m.round_form_application()}
              </FieldLabel>
              <ChoiceSelect
                id={`${formId}-app`}
                value={form.application}
                options={applications.map((a) => a.id)}
                label={(id) => {
                  const a = applications.find((x) => x.id === id);
                  return a ? `${a.title} — ${a.company}` : id;
                }}
                onChange={(v) => set('application', v)}
                emptyLabel={unattached ? m.round_no_application() : undefined}
              />
              {checked && errors.application && (
                <FieldError>{errors.application}</FieldError>
              )}
            </Field>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor={`${formId}-kind`}>
                {m.round_form_kind()}
              </FieldLabel>
              <ChoiceSelect
                id={`${formId}-kind`}
                value={form.kind}
                options={InterviewKindSchema.options}
                label={kindLabel}
                onChange={(v) => set('kind', (v || 'other') as InterviewKind)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${formId}-format`}>
                {m.round_form_format()}
              </FieldLabel>
              <ChoiceSelect
                id={`${formId}-format`}
                value={form.format}
                options={InterviewFormatSchema.options}
                label={formatLabel}
                onChange={(v) => set('format', v)}
                emptyLabel={m.track_form_not_set()}
              />
            </Field>
          </div>

          {managed && editing && <ManagedInGoogle round={editing} />}

          {!managed && (
            <>
              <Field>
                <FieldLabel htmlFor={`${formId}-title`}>
                  {m.round_form_name()}
                </FieldLabel>
                <Input
                  id={`${formId}-title`}
                  value={form.title}
                  maxLength={120}
                  placeholder={m.round_form_name_placeholder()}
                  onChange={(e) => set('title', e.target.value)}
                />
              </Field>

              <fieldset className="grid gap-3">
                <legend className="mb-1 text-sm font-medium">
                  {takeHome ? m.round_form_due() : m.round_form_when()}
                </legend>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_auto_1fr]">
                  <Field>
                    <FieldLabel htmlFor={`${formId}-date`}>
                      {m.round_form_date()}
                    </FieldLabel>
                    <Input
                      id={`${formId}-date`}
                      type="date"
                      value={form.date}
                      required
                      onChange={(e) => set('date', e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`${formId}-time`}>
                      {m.round_form_time()}
                    </FieldLabel>
                    <Input
                      id={`${formId}-time`}
                      type="time"
                      value={form.time}
                      required
                      onChange={(e) => set('time', e.target.value)}
                    />
                  </Field>
                  <Field className="col-span-2 sm:col-span-1">
                    <FieldLabel htmlFor={`${formId}-zone`}>
                      {m.round_form_zone()}
                    </FieldLabel>
                    <Input
                      id={`${formId}-zone`}
                      list={zonesId}
                      value={form.zone}
                      aria-invalid={!zoneValid || undefined}
                      onChange={(e) => set('zone', e.target.value)}
                    />
                    <datalist id={zonesId}>
                      {zones.map((z) => (
                        <option key={z} value={z} />
                      ))}
                    </datalist>
                  </Field>
                </div>
                {resolved?.adjusted && (
                  <p
                    role="status"
                    className="rounded-lg bg-amber-100/70 px-3 py-2 text-sm text-amber-950 dark:bg-amber-400/15 dark:text-amber-100"
                  >
                    {m.round_form_dst({
                      time: timeOf(resolved.instant.toISOString(), form.zone),
                    })}
                  </p>
                )}
                {checked && errors.when && (
                  <p className="text-sm text-destructive">{errors.when}</p>
                )}
                {!takeHome && (
                  <Field className="max-w-40">
                    <FieldLabel htmlFor={`${formId}-duration`}>
                      {m.round_form_duration()}
                    </FieldLabel>
                    <Input
                      id={`${formId}-duration`}
                      type="number"
                      inputMode="numeric"
                      min={5}
                      max={720}
                      step={5}
                      value={form.duration}
                      onChange={(e) => set('duration', e.target.value)}
                    />
                  </Field>
                )}
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor={`${formId}-location`}>
                    {m.round_form_location()}
                  </FieldLabel>
                  <Input
                    id={`${formId}-location`}
                    value={form.location}
                    maxLength={300}
                    onChange={(e) => set('location', e.target.value)}
                  />
                </Field>
                <Field data-invalid={checked && Boolean(errors.meeting_url)}>
                  <FieldLabel htmlFor={`${formId}-link`}>
                    {m.round_form_link()}
                  </FieldLabel>
                  <Input
                    id={`${formId}-link`}
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    value={form.meeting_url}
                    aria-invalid={
                      (checked && Boolean(errors.meeting_url)) || undefined
                    }
                    onChange={(e) => set('meeting_url', e.target.value)}
                  />
                  {checked && errors.meeting_url && (
                    <FieldError>{errors.meeting_url}</FieldError>
                  )}
                </Field>
              </div>
            </>
          )}

          <Field>
            <FieldLabel htmlFor={`${formId}-prep`}>
              {m.round_form_prep()}
            </FieldLabel>
            <Textarea
              id={`${formId}-prep`}
              rows={4}
              maxLength={10_000}
              value={form.prep_notes}
              placeholder={m.round_form_prep_placeholder()}
              onChange={(e) => set('prep_notes', e.target.value)}
            />
          </Field>
          {editing && !managed && <OpenInGoogle round={editing} />}
        </form>

        <SheetFooter className={FORM_SHEET_FOOTER}>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {unattached ? m.common_close() : m.track_cancel()}
          </Button>
          <Button type="submit" form={formId} disabled={busy}>
            {editing ? m.track_form_save() : m.round_form_submit()}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/** What someone else's event says of itself: read here, changed in Google. */
function ManagedInGoogle({ round }: { round: InterviewRoundView }) {
  const when = roundWhen(round);
  return (
    <section
      aria-label={m.gcal_managed_title()}
      className="grid justify-items-start gap-3 rounded-lg border bg-(--color-surface-2) p-4 text-sm"
    >
      <div className="grid gap-1">
        {round.title && (
          <p className="font-semibold wrap-anywhere">{round.title}</p>
        )}
        <p>
          <time dateTime={round.starts_at}>{when.local}</time>
          {when.own && (
            <span className="text-(--color-text-muted)"> · {when.own}</span>
          )}
          {round.duration_minutes &&
            ` · ${m.round_minutes({ minutes: round.duration_minutes })}`}
        </p>
        {round.location && <p className="wrap-anywhere">{round.location}</p>}
        {round.meeting_url && (
          <a
            href={round.meeting_url}
            target="_blank"
            rel="noopener noreferrer"
            className="wrap-anywhere text-(--color-accent) underline"
          >
            {round.meeting_url}
          </a>
        )}
      </div>
      <p className="text-(--color-text-muted)">{m.gcal_managed_body()}</p>
      <OpenInGoogle round={round} />
    </section>
  );
}

/** The round's event in Google, when it has one. */
function OpenInGoogle({ round }: { round: InterviewRoundView }) {
  if (!round.google?.url) return null;
  return (
    <a
      href={round.google.url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        buttonVariants({ size: 'sm', variant: 'outline' }),
        'justify-self-start self-start',
      )}
    >
      <IconExternalLink />
      {m.gcal_open()}
    </a>
  );
}
