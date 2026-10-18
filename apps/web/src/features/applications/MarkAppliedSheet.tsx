import { useEffect, useId, useState, type FormEvent } from 'react';
import {
  PayPeriodSchema,
  type ApplicationView,
  type PayPeriod,
  type SubmissionRequest,
} from '@resumegraph/core';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useIsMobile } from '@/hooks/use-mobile';
import { ApplicationRefusedError } from '../../api.js';
import { titleOf } from '../../documentTitle.js';
import { letterTitle } from '../cover/CoverLetterItem.js';
import { m } from '../../i18n/index.js';
import { ChoiceSelect, localCurrency } from './ApplicationDrawer.js';
import { periodLabel } from './labels.js';
import type { LibraryState } from './useLibrary.js';

export interface MarkAppliedSheetProps {
  open: boolean;
  view: ApplicationView;
  state: LibraryState;
  onClose: () => void;
  onSubmit: (submission: SubmissionRequest) => Promise<void>;
}

/** Today in the reader's calendar, as an `<input type="date">` value. */
function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const refusalMessage = (reason: string) =>
  reason === 'currency_mismatch'
    ? m.track_sent_currency_mismatch()
    : reason === 'future' || reason === 'before_creation'
      ? m.track_sent_bad_date()
      : m.track_action_failed();

/**
 * Record what was sent: the resume, the letter, the day and the salary asked
 * for. A saved application moves to Applied; a later one keeps its stage.
 */
export function MarkAppliedSheet({
  open,
  view,
  state,
  onClose,
  onSubmit,
}: MarkAppliedSheetProps) {
  const narrow = useIsMobile();
  const formId = useId();
  const c = view.compensation;
  const ready = state.status === 'ready' ? state : null;
  const linked = new Set(view.documents.map((d) => d.id));

  const runs = (ready?.runs ?? [])
    .filter((r) => r.status === 'done' && !r.archived_at)
    .sort(
      (a, b) => Number(linked.has(b.run_id)) - Number(linked.has(a.run_id)),
    );
  const letters = (ready?.letters ?? [])
    .filter((l) => !l.archived_at)
    .sort((a, b) => Number(linked.has(b.id)) - Number(linked.has(a.id)));

  const [runId, setRunId] = useState('');
  const [letterId, setLetterId] = useState('');
  const [date, setDate] = useState(today);
  const [asked, setAsked] = useState('');
  const [currency, setCurrency] = useState('');
  const [period, setPeriod] = useState<PayPeriod>('year');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setRunId(view.submission?.run_id ?? '');
    setLetterId(view.submission?.cover_letter_id ?? '');
    setDate(view.submission?.at.slice(0, 10) ?? today());
    setAsked(c?.asked?.toString() ?? '');
    setCurrency(c?.currency ?? localCurrency());
    setPeriod(c?.period ?? 'year');
    setFailure(null);
  }, [open, view.submission, c?.asked, c?.currency, c?.period]);

  /* The first offered resume, once the library is in, when none is chosen. */
  const firstRun = runs[0]?.run_id;
  useEffect(() => {
    if (open && !runId && firstRun) setRunId(firstRun);
  }, [open, runId, firstRun]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!runId) return;
    const amount = asked.trim()
      ? Number(asked.replace(/[^\d]/g, ''))
      : undefined;
    setBusy(true);
    setFailure(null);
    try {
      await onSubmit({
        run_id: runId,
        ...(letterId && { cover_letter_id: letterId }),
        /* Today is "now"; noon of an earlier day keeps it in that day anywhere. */
        ...(date &&
          date !== today() && {
            at: new Date(`${date}T12:00:00`).toISOString(),
          }),
        ...(amount !== undefined && {
          asked: { amount, currency: currency.toUpperCase(), period },
        }),
      });
      onClose();
    } catch (error) {
      setFailure(
        error instanceof ApplicationRefusedError
          ? refusalMessage(error.reason)
          : m.track_action_failed(),
      );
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
            {m.track_sent_title()}
          </SheetTitle>
          <SheetDescription>
            {m.track_close_lede({ title: view.title, company: view.company })}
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
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          )}
          {!ready ? (
            <div className="grid gap-3" aria-busy="true">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : runs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {m.track_sent_no_resume()}
            </p>
          ) : (
            <>
              <Field>
                <FieldLabel htmlFor={`${formId}-resume`}>
                  {m.track_sent_resume()}
                </FieldLabel>
                <ChoiceSelect
                  id={`${formId}-resume`}
                  value={runId}
                  options={runs.map((r) => r.run_id)}
                  label={(id) => {
                    const run = runs.find((r) => r.run_id === id);
                    return run ? titleOf(run) : id;
                  }}
                  onChange={setRunId}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`${formId}-letter`}>
                  {m.track_sent_letter()}
                </FieldLabel>
                <ChoiceSelect
                  id={`${formId}-letter`}
                  value={letterId}
                  options={letters.map((l) => l.id)}
                  label={(id) => {
                    const letter = letters.find((l) => l.id === id);
                    return letter ? letterTitle(letter) : id;
                  }}
                  onChange={setLetterId}
                  emptyLabel={m.track_sent_no_letter()}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`${formId}-date`}>
                  {m.track_sent_date()}
                </FieldLabel>
                <Input
                  id={`${formId}-date`}
                  type="date"
                  value={date}
                  max={today()}
                  onChange={(e) => setDate(e.target.value)}
                />
              </Field>
              <fieldset className="grid gap-3">
                <legend className="mb-1 text-sm font-medium">
                  {m.track_sent_asked()}
                </legend>
                <div className="grid grid-cols-3 gap-3">
                  <Field className="col-span-3 sm:col-span-1">
                    <FieldLabel htmlFor={`${formId}-asked`}>
                      {m.track_sent_amount()}
                    </FieldLabel>
                    <Input
                      id={`${formId}-asked`}
                      inputMode="numeric"
                      value={asked}
                      onChange={(e) => setAsked(e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`${formId}-currency`}>
                      {m.track_form_currency()}
                    </FieldLabel>
                    <Input
                      id={`${formId}-currency`}
                      value={currency}
                      maxLength={3}
                      disabled={Boolean(c)}
                      onChange={(e) =>
                        setCurrency(e.target.value.toUpperCase())
                      }
                    />
                  </Field>
                  <Field className="col-span-2 sm:col-span-1">
                    <FieldLabel htmlFor={`${formId}-period`}>
                      {m.track_form_period()}
                    </FieldLabel>
                    {c ? (
                      <Input
                        id={`${formId}-period`}
                        value={periodLabel(c.period)}
                        disabled
                      />
                    ) : (
                      <ChoiceSelect
                        id={`${formId}-period`}
                        value={period}
                        options={PayPeriodSchema.options}
                        label={periodLabel}
                        onChange={(v) => setPeriod((v || 'year') as PayPeriod)}
                      />
                    )}
                  </Field>
                </div>
                {c && (
                  <FieldDescription>
                    {m.track_sent_asked_hint()}
                  </FieldDescription>
                )}
              </fieldset>
            </>
          )}
        </form>

        <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {m.track_cancel()}
          </Button>
          <Button type="submit" form={formId} disabled={busy || !runId}>
            {m.track_sent_save()}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
