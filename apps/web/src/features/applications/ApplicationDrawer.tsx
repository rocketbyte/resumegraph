import { useEffect, useState, type FormEvent } from 'react';
import {
  ApplicationPatchSchema,
  ApplicationSourceSchema,
  NewApplicationSchema,
  PIPELINE_STAGES,
  PayPeriodSchema,
  WorkModeSchema,
  type ApplicationPatch,
  type ApplicationSource,
  type ApplicationSummary,
  type NewApplication,
  type PayPeriod,
  type PipelineStage,
  type WorkMode,
} from '@cvgs/core';
import { IconChevronDown } from '@tabler/icons-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { Field, Input } from '../../ui/index.js';
import { getLocale } from '../../paraglide/runtime.js';
import { m } from '../../i18n/index.js';
import {
  ApplicationConflictError,
  ApplicationLimitReachedError,
} from '../../api.js';
import {
  periodLabel,
  sourceLabel,
  stageLabel,
  workModeLabel,
} from './labels.js';
import { stageTone } from './stageTone.js';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';

interface Form {
  title: string;
  company: string;
  stage: PipelineStage;
  posting_url: string;
  location: string;
  work_mode: WorkMode | '';
  source: ApplicationSource | '';
  currency: string;
  period: PayPeriod;
  posted_min: string;
  posted_max: string;
  asked: string;
}

/** The currency a new application starts in: the one the reader's region uses. */
export function localCurrency(): string {
  const region = new Intl.Locale(getLocale()).maximize().region;
  const byRegion: Record<string, string> = {
    US: 'USD',
    GB: 'GBP',
    CA: 'CAD',
    AU: 'AUD',
    MX: 'MXN',
    ES: 'EUR',
    DE: 'EUR',
    FR: 'EUR',
    IT: 'EUR',
    NL: 'EUR',
    AR: 'ARS',
    CO: 'COP',
    CL: 'CLP',
    PE: 'PEN',
    DO: 'DOP',
    BR: 'BRL',
    IN: 'INR',
  };
  return (region && byRegion[region]) ?? 'USD';
}

function formFrom(item?: ApplicationSummary): Form {
  const c = item?.compensation;
  const stage = item?.stage;
  return {
    title: item?.title ?? '',
    company: item?.company ?? '',
    stage:
      stage && (PIPELINE_STAGES as readonly string[]).includes(stage)
        ? (stage as PipelineStage)
        : 'saved',
    posting_url: item?.posting_url ?? '',
    location: item?.location ?? '',
    work_mode: item?.work_mode ?? '',
    source: item?.source ?? '',
    currency: c?.currency ?? localCurrency(),
    period: c?.period ?? 'year',
    posted_min: c?.posted_min?.toString() ?? '',
    posted_max: c?.posted_max?.toString() ?? '',
    asked: c?.asked?.toString() ?? '',
  };
}

const amount = (value: string) =>
  value.trim() === '' ? undefined : Number(value.replace(/[^\d]/g, ''));

/** The form as the contract's fields; `undefined` for anything left empty. */
function fieldsOf(form: Form) {
  const figures = {
    posted_min: amount(form.posted_min),
    posted_max: amount(form.posted_max),
    asked: amount(form.asked),
  };
  const hasSalary = Object.values(figures).some((v) => v !== undefined);
  return {
    title: form.title.trim(),
    company: form.company.trim(),
    location: form.location.trim() || undefined,
    posting_url: form.posting_url.trim() || undefined,
    work_mode: form.work_mode || undefined,
    source: form.source || undefined,
    compensation: hasSalary
      ? {
          currency: form.currency.trim().toUpperCase(),
          period: form.period,
          ...Object.fromEntries(
            Object.entries(figures).filter(([, v]) => v !== undefined),
          ),
        }
      : undefined,
  };
}

/** An edit: every optional field the candidate emptied is cleared with `null`. */
function patchOf(form: Form): ApplicationPatch {
  const fields = fieldsOf(form);
  return {
    title: fields.title,
    company: fields.company,
    location: fields.location ?? null,
    posting_url: fields.posting_url ?? null,
    work_mode: fields.work_mode ?? null,
    source: fields.source ?? null,
    compensation: fields.compensation ?? null,
  };
}

type Errors = Partial<
  Record<'title' | 'company' | 'posting_url' | 'range', string>
>;

function errorsOf(issues: { path: PropertyKey[] }[]): Errors {
  const errors: Errors = {};
  for (const issue of issues) {
    const [head, sub] = issue.path;
    if (head === 'title') errors.title = m.track_form_required();
    else if (head === 'company') errors.company = m.track_form_required();
    else if (head === 'posting_url')
      errors.posting_url = m.track_form_invalid_link();
    else if (head === 'compensation' && sub === 'posted_min') {
      errors.range = m.track_form_range_order();
    }
  }
  return errors;
}

export interface ApplicationDrawerProps {
  open: boolean;
  /** Absent to add one; present to edit it. */
  editing?: ApplicationSummary;
  onClose: () => void;
  onCreate: (input: NewApplication) => Promise<unknown>;
  onUpdate: (
    item: ApplicationSummary,
    patch: ApplicationPatch,
  ) => Promise<unknown>;
  /** After a conflict: the application as it is now, to edit again. */
  onConflict: (item: ApplicationSummary) => Promise<ApplicationSummary | null>;
}

/**
 * Adding asks for two things — the role and the company. Everything else is
 * offered, and the salary waits behind "More details" so the form stays short
 * enough to fill while a recruiter is on the phone. A drawer rather than a
 * dialog: the board stays in view beside it.
 */
export function ApplicationDrawer({
  open,
  editing,
  onClose,
  onCreate,
  onUpdate,
  onConflict,
}: ApplicationDrawerProps) {
  const [form, setForm] = useState<Form>(() => formFrom(editing));
  const [base, setBase] = useState(editing);
  const [more, setMore] = useState(
    Boolean(editing?.compensation || editing?.source),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const narrow = useIsMobile();

  useEffect(() => {
    if (!open) return;
    setForm(formFrom(editing));
    setBase(editing);
    setMore(Boolean(editing?.compensation || editing?.source));
    setErrors({});
    setFailure(null);
  }, [open, editing]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    setFailure(null);
    const parsed = base
      ? ApplicationPatchSchema.safeParse(patchOf(form))
      : NewApplicationSchema.safeParse({
          ...fieldsOf(form),
          stage: form.stage,
        });
    if (!parsed.success) {
      setErrors(errorsOf(parsed.error.issues));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      if (base) await onUpdate(base, parsed.data as ApplicationPatch);
      else await onCreate(parsed.data as NewApplication);
      onClose();
    } catch (error) {
      if (error instanceof ApplicationConflictError && base) {
        /* Reload what is stored, keep what was typed, and say why. */
        const fresh = await onConflict(base).catch(() => null);
        if (fresh) setBase(fresh);
        setFailure(m.track_form_conflict());
      } else if (error instanceof ApplicationLimitReachedError) {
        setFailure(m.track_form_limit());
      } else {
        setFailure(m.track_form_failed());
      }
    } finally {
      setBusy(false);
    }
  }

  const formId = 'application-form';
  const select = <T extends string>(
    id: string,
    value: T | '',
    options: readonly T[],
    label: (option: T) => string,
    onChange: (value: T | '') => void,
    optional = true,
  ) => (
    <ChoiceSelect
      id={id}
      value={value}
      options={options}
      label={label}
      onChange={onChange}
      emptyLabel={optional ? m.track_form_not_set() : undefined}
    />
  );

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
        className="gap-0 p-0 data-[side=bottom]:max-h-[92dvh] data-[side=right]:w-full data-[side=right]:sm:max-w-lg"
      >
        <SheetHeader className="border-b p-5 pr-12">
          <SheetTitle className="font-heading text-lg">
            {base ? m.track_form_edit_title() : m.track_form_add_title()}
          </SheetTitle>
          <SheetDescription>
            {base
              ? m.track_close_lede({ title: base.title, company: base.company })
              : m.track_form_add_description()}
          </SheetDescription>
        </SheetHeader>

        <form
          id={formId}
          className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5"
          onSubmit={submit}
          noValidate
        >
          {failure && <Alert variant="destructive">{failure}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={m.track_form_role()} error={errors.title}>
              {({ id, describedBy, invalid }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  invalid={invalid}
                  value={form.title}
                  maxLength={200}
                  autoFocus
                  required
                  onChange={(e) => set('title', e.target.value)}
                />
              )}
            </Field>
            <Field label={m.track_form_company()} error={errors.company}>
              {({ id, describedBy, invalid }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  invalid={invalid}
                  value={form.company}
                  maxLength={200}
                  required
                  onChange={(e) => set('company', e.target.value)}
                />
              )}
            </Field>
          </div>

          <Field label={m.track_form_link()} error={errors.posting_url}>
            {({ id, describedBy, invalid }) => (
              <Input
                id={id}
                type="url"
                inputMode="url"
                placeholder="https://"
                aria-describedby={describedBy}
                invalid={invalid}
                value={form.posting_url}
                onChange={(e) => set('posting_url', e.target.value)}
              />
            )}
          </Field>

          {!base && (
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">
                {m.track_form_where()}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(['saved', 'applied'] as const).map((stage) => (
                  <label key={stage} className="cursor-pointer">
                    <input
                      type="radio"
                      name="stage"
                      value={stage}
                      className="peer sr-only"
                      checked={form.stage === stage}
                      onChange={() => set('stage', stage)}
                    />
                    <span className="flex h-full items-start gap-3 rounded-xl border p-3 transition-colors hover:bg-muted/50 peer-checked:border-primary peer-checked:bg-primary/5 peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'mt-1.5 size-2.5 shrink-0 rounded-full',
                          stageTone(stage).dot,
                        )}
                      />
                      <span className="grid gap-0.5">
                        <span className="text-sm font-medium">
                          {stageLabel(stage)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {stage === 'saved'
                            ? m.track_form_saved_hint()
                            : m.track_form_applied_hint()}
                        </span>
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <label
                  htmlFor={`${formId}-later`}
                  className="text-sm text-muted-foreground"
                >
                  {m.track_form_further()}
                </label>
                <div className="w-44">
                  <ChoiceSelect
                    id={`${formId}-later`}
                    value={
                      form.stage === 'saved' || form.stage === 'applied'
                        ? ''
                        : form.stage
                    }
                    options={PIPELINE_STAGES.filter(
                      (s) => s !== 'saved' && s !== 'applied',
                    )}
                    label={stageLabel}
                    onChange={(v) => set('stage', v || 'applied')}
                    emptyLabel={m.track_form_not_yet()}
                  />
                </div>
              </div>
            </fieldset>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={m.track_form_location()}>
              {({ id }) => (
                <Input
                  id={id}
                  value={form.location}
                  maxLength={200}
                  onChange={(e) => set('location', e.target.value)}
                />
              )}
            </Field>
            <Field label={m.track_form_work_mode()}>
              {({ id }) =>
                select(
                  id,
                  form.work_mode,
                  WorkModeSchema.options,
                  workModeLabel,
                  (v) => set('work_mode', v),
                )
              }
            </Field>
          </div>

          <details
            className="group rounded-lg border"
            open={more}
            onToggle={(e) => setMore((e.target as HTMLDetailsElement).open)}
          >
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
              {m.track_form_more()}
              <IconChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <div className="grid gap-4 border-t p-4">
              <fieldset className="grid gap-4">
                <legend className="mb-1 text-sm font-medium">
                  {m.track_form_salary()}
                </legend>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <Field label={m.track_form_currency()}>
                    {({ id }) => (
                      <Input
                        id={id}
                        value={form.currency}
                        maxLength={3}
                        autoCapitalize="characters"
                        onChange={(e) =>
                          set('currency', e.target.value.toUpperCase())
                        }
                      />
                    )}
                  </Field>
                  <Field label={m.track_form_period()}>
                    {({ id }) =>
                      select(
                        id,
                        form.period,
                        PayPeriodSchema.options,
                        periodLabel,
                        (v) => set('period', (v || 'year') as PayPeriod),
                        false,
                      )
                    }
                  </Field>
                  <Field
                    label={m.track_form_asked()}
                    className="col-span-2 sm:col-span-1"
                  >
                    {({ id }) => (
                      <Input
                        id={id}
                        inputMode="numeric"
                        value={form.asked}
                        onChange={(e) => set('asked', e.target.value)}
                      />
                    )}
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label={m.track_form_posted_min()} error={errors.range}>
                    {({ id, describedBy, invalid }) => (
                      <Input
                        id={id}
                        inputMode="numeric"
                        aria-describedby={describedBy}
                        invalid={invalid}
                        value={form.posted_min}
                        onChange={(e) => set('posted_min', e.target.value)}
                      />
                    )}
                  </Field>
                  <Field label={m.track_form_posted_max()}>
                    {({ id }) => (
                      <Input
                        id={id}
                        inputMode="numeric"
                        value={form.posted_max}
                        onChange={(e) => set('posted_max', e.target.value)}
                      />
                    )}
                  </Field>
                </div>
              </fieldset>
              <Field label={m.track_form_source()}>
                {({ id }) =>
                  select(
                    id,
                    form.source,
                    ApplicationSourceSchema.options,
                    sourceLabel,
                    (v) => set('source', v),
                  )
                }
              </Field>
            </div>
          </details>
        </form>

        <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {m.track_cancel()}
          </Button>
          <Button type="submit" form={formId} loading={busy}>
            {base ? m.track_form_save() : m.track_add()}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/** A shadcn select over a fixed set of options, with "not set" when optional. */
export function ChoiceSelect<T extends string>({
  id,
  value,
  options,
  label,
  onChange,
  emptyLabel,
}: {
  id: string;
  value: T | '';
  options: readonly T[];
  label: (option: T) => string;
  onChange: (value: T | '') => void;
  emptyLabel?: string;
}) {
  const NONE = '__none__';
  const items = [
    ...(emptyLabel ? [{ value: NONE, label: emptyLabel }] : []),
    ...options.map((o) => ({ value: o as string, label: label(o) })),
  ];
  return (
    <Select
      items={items}
      value={value === '' ? (emptyLabel ? NONE : null) : value}
      onValueChange={(next) =>
        onChange(!next || next === NONE ? '' : (next as T))
      }
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
