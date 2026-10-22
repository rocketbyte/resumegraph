import { useEffect, useState, type FormEvent } from 'react';
import {
  ApplicationPatchSchema,
  ApplicationSourceSchema,
  NewApplicationSchema,
  PIPELINE_STAGES,
  PayPeriodSchema,
  type ApplicationPatch,
  type ApplicationSource,
  type ApplicationSummary,
  type NewApplication,
  type PayPeriod,
  type PipelineStage,
  type WorkMode,
} from '@resumegraph/core';
import { IconLink, IconMinus, IconPlus } from '@tabler/icons-react';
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
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  FORM_OPTIONAL,
  FORM_SHEET,
  FORM_SHEET_BODY,
  FORM_SHEET_FOOTER,
  FORM_SHEET_HEADER,
  FORM_SHEET_TITLE,
} from '@/components/form-sheet';

/** Work modes as a person reads them, most flexible first. */
const WORK_MODES: readonly WorkMode[] = ['remote', 'hybrid', 'onsite'];

interface Form {
  title: string;
  company: string;
  stage: PipelineStage;
  posting_url: string;
  location: string;
  work_mode: WorkMode | '';
  source: ApplicationSource | '';
  deadline: string;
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
        : /* The board starts at Applied, so a new card lands on it. */
          'applied',
    posting_url: item?.posting_url ?? '',
    location: item?.location ?? '',
    work_mode: item?.work_mode ?? '',
    source: item?.source ?? '',
    deadline: item?.deadline ?? '',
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
    deadline: form.deadline || undefined,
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
    deadline: fields.deadline ?? null,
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
    value: T | '',
    options: readonly T[],
    label: (option: T) => string,
    onChange: (value: T | '') => void,
    optional = true,
  ) => (
    <ChoiceSelect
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
        className={FORM_SHEET}
      >
        <SheetHeader className={FORM_SHEET_HEADER}>
          <SheetTitle className={FORM_SHEET_TITLE}>
            {base ? m.track_form_edit_title() : m.track_form_add_title()}
          </SheetTitle>
          <SheetDescription>
            {base
              ? m.track_close_lede({ title: base.title, company: base.company })
              : m.track_form_add_lede()}
          </SheetDescription>
        </SheetHeader>

        <form
          id={formId}
          className={FORM_SHEET_BODY}
          onSubmit={submit}
          noValidate
        >
          {failure && <Alert variant="destructive">{failure}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field invalid={Boolean(errors.title)}>
              <FieldLabel>{m.track_form_role()}</FieldLabel>
              <Input
                value={form.title}
                placeholder={m.track_form_role_placeholder()}
                maxLength={200}
                autoFocus
                required
                onChange={(e) => set('title', e.target.value)}
              />
              <FieldError>{errors.title}</FieldError>
            </Field>
            <Field invalid={Boolean(errors.company)}>
              <FieldLabel>{m.track_form_company()}</FieldLabel>
              <Input
                value={form.company}
                placeholder={m.track_form_company_placeholder()}
                maxLength={200}
                required
                onChange={(e) => set('company', e.target.value)}
              />
              <FieldError>{errors.company}</FieldError>
            </Field>
          </div>

          <Field invalid={Boolean(errors.posting_url)}>
            <FieldLabel>
              {m.track_form_link()}{' '}
              <span className={FORM_OPTIONAL}>{m.form_optional()}</span>
            </FieldLabel>
            <InputGroup>
              <InputGroupAddon>
                <IconLink />
              </InputGroupAddon>
              <InputGroupInput
                type="url"
                inputMode="url"
                placeholder="https://"
                value={form.posting_url}
                onChange={(e) => set('posting_url', e.target.value)}
              />
            </InputGroup>
            <FieldError>{errors.posting_url}</FieldError>
          </Field>

          {!base && (
            <fieldset className="grid gap-2">
              <legend className="mb-2 font-medium">
                {m.track_form_where()}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(['saved', 'applied'] as const).map((stage) => (
                  <label
                    key={stage}
                    className="group flex cursor-pointer items-start gap-2.5 rounded-md border p-3 transition-colors hover:bg-(--color-hover-tint) has-checked:border-primary has-checked:bg-(--color-accent-weak) has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
                  >
                    <input
                      type="radio"
                      name="stage"
                      value={stage}
                      className="mt-0.5 accent-primary outline-none"
                      checked={form.stage === stage}
                      onChange={() => set('stage', stage)}
                    />
                    <span className="grid gap-0.5">
                      <span className="flex items-center gap-1.5 text-[0.8125rem] font-semibold">
                        <span
                          aria-hidden="true"
                          className={cn(
                            'size-2 shrink-0 rounded-[2px]',
                            stageTone(stage).dot,
                          )}
                        />
                        {stageLabel(stage)}
                      </span>
                      <span className="text-xs text-(--color-text-muted) group-has-checked:text-(--color-accent-ink)">
                        {stage === 'saved'
                          ? m.track_form_saved_hint()
                          : m.track_form_applied_hint()}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <label
                  htmlFor={`${formId}-later`}
                  className="text-[0.8125rem] text-(--color-text-muted)"
                >
                  {m.track_form_further()}
                </label>
                <div>
                  <ChoiceSelect
                    id={`${formId}-later`}
                    triggerClassName="h-8 w-auto gap-2 border-0 bg-(--color-surface-2) font-semibold shadow-none dark:bg-(--color-surface-2)"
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
            <Field>
              <FieldLabel>{m.track_fact_deadline()}</FieldLabel>
              <Input
                type="date"
                value={form.deadline}
                onChange={(e) => set('deadline', e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel>{m.track_form_location()}</FieldLabel>
              <Input
                value={form.location}
                placeholder={m.track_form_location_placeholder()}
                maxLength={200}
                onChange={(e) => set('location', e.target.value)}
              />
            </Field>
          </div>

          {/* One of three, or none: pressing the chosen one again clears it. */}
          <fieldset className="grid gap-2">
            <legend className="mb-2 font-medium">
              {m.track_form_work_mode()}
            </legend>
            <ToggleGroup
              variant="segmented"
              className="w-full"
              value={form.work_mode ? [form.work_mode] : []}
              onValueChange={(value) =>
                set('work_mode', (value[0] as WorkMode | undefined) ?? '')
              }
            >
              {WORK_MODES.map((mode) => (
                <ToggleGroupItem key={mode} value={mode} className="flex-1">
                  {workModeLabel(mode)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>

          <div className="border-t pt-2">
            <button
              type="button"
              aria-expanded={more}
              aria-controls={`${formId}-more`}
              onClick={() => setMore((open) => !open)}
              className="flex h-10 w-full cursor-pointer items-center gap-2 rounded-md text-[0.8125rem] font-semibold hover:text-(--color-accent)"
            >
              {more ? (
                <IconMinus className="size-4" />
              ) : (
                <IconPlus className="size-4" />
              )}
              {m.track_form_more()}
            </button>
          </div>
          {more && (
            <div id={`${formId}-more`} className="grid gap-4">
              <fieldset className="grid gap-4">
                <legend className="mb-1 text-sm font-medium">
                  {m.track_form_salary()}
                </legend>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <Field>
                    <FieldLabel>{m.track_form_currency()}</FieldLabel>
                    <Input
                      value={form.currency}
                      maxLength={3}
                      autoCapitalize="characters"
                      onChange={(e) =>
                        set('currency', e.target.value.toUpperCase())
                      }
                    />
                  </Field>
                  <Field>
                    <FieldLabel>{m.track_form_period()}</FieldLabel>
                    {select(
                      form.period,
                      PayPeriodSchema.options,
                      periodLabel,
                      (v) => set('period', (v || 'year') as PayPeriod),
                      false,
                    )}
                  </Field>
                  <Field className="col-span-2 sm:col-span-1">
                    <FieldLabel>{m.track_form_asked()}</FieldLabel>
                    <Input
                      inputMode="numeric"
                      value={form.asked}
                      onChange={(e) => set('asked', e.target.value)}
                    />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field invalid={Boolean(errors.range)}>
                    <FieldLabel>{m.track_form_posted_min()}</FieldLabel>
                    <Input
                      inputMode="numeric"
                      value={form.posted_min}
                      onChange={(e) => set('posted_min', e.target.value)}
                    />
                    <FieldError>{errors.range}</FieldError>
                  </Field>
                  <Field>
                    <FieldLabel>{m.track_form_posted_max()}</FieldLabel>
                    <Input
                      inputMode="numeric"
                      value={form.posted_max}
                      onChange={(e) => set('posted_max', e.target.value)}
                    />
                  </Field>
                </div>
              </fieldset>
              <Field>
                <FieldLabel>{m.track_form_source()}</FieldLabel>
                {select(
                  form.source,
                  ApplicationSourceSchema.options,
                  sourceLabel,
                  (v) => set('source', v),
                )}
              </Field>
            </div>
          )}
        </form>

        <SheetFooter className={FORM_SHEET_FOOTER}>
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
  triggerClassName,
}: {
  id?: string;
  /** Overrides for the trigger, e.g. a compact inline choice. */
  triggerClassName?: string;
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
      <SelectTrigger id={id} className={cn('w-full', triggerClassName)}>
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
