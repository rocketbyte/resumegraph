import { useRef, useState, type ReactNode } from 'react';
import {
  DENSITIES,
  DOCUMENT_FONTS,
  INK_COLORS,
  ROLE_SIZE_DEFAULT,
  ROLE_SIZE_MAX,
  ROLE_SIZE_MIN,
  ROLE_SIZE_STEP,
  SCALE_MAX,
  SCALE_MIN,
  SCALE_STEP,
  THEMES,
  applyTheme,
  normalizeRoleSize,
  normalizeScale,
  type DensityId,
  type DocumentStyle,
  type FieldFormat,
  type FieldStepId,
  type HeadingCaseId,
  type HeadingWeightId,
  type LetterSpacingId,
  type LineHeightId,
  type Locale,
  type ThemeId,
} from '@resumegraph/core';
import {
  IconChevronDown,
  IconMinus,
  IconPlus,
  IconPointer,
} from '@tabler/icons-react';
import { cn } from '@/lib/utils';
import { ALIGNMENTS, AlignIcon } from '../controls.js';
import { densityName, themeText } from '../../../i18n/core-text.js';
import { LOCALE_NAMES, locales, m } from '../../../i18n/index.js';
import { ColorSelect } from './ColorSelect.js';
import { FontPicker } from './FontPicker.js';

/**
 * The Style tab: the selected line's tools pinned on top, then the document's
 * style in collapsible sections — Theme, Typography, Size, Spacing, Colors —
 * each showing its current value in its header, so a closed section still says
 * what the document is set in.
 *
 * Every control writes a value from a catalog in core: no free colour, no free
 * size, no font the library does not ship. Every preset starts on the
 * template's own choice and stores nothing until changed.
 */
export function StylePanel({
  style,
  onStyleChange,
  language,
  onLanguageChange,
  selected,
  onFieldChange,
}: {
  style: DocumentStyle;
  onStyleChange: (style: DocumentStyle) => void;
  language?: Locale;
  onLanguageChange?: (language: Locale) => void;
  selected: FieldFormat | null;
  onFieldChange: (patch: Partial<Omit<FieldFormat, 'path'>>) => void;
}) {
  const [open, setOpen] = useState<ReadonlySet<SectionId>>(
    () => new Set(['theme', 'typography']),
  );
  const toggle = (id: SectionId) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const set = <K extends keyof DocumentStyle>(
    key: K,
    value: DocumentStyle[K] | undefined,
  ) => onStyleChange(withPreset(style, key, value));

  const roleSizes: {
    key: 'nameSize' | 'headingSize' | 'bodySize';
    label: string;
  }[] = [
    { key: 'nameSize', label: m.rail_size_name() },
    { key: 'headingSize', label: m.rail_size_headings() },
    { key: 'bodySize', label: m.rail_size_body() },
  ];
  const sized = roleSizes.some((r) => style[r.key] !== undefined);
  const headingFont = style.headingFont
    ? DOCUMENT_FONTS[style.headingFont].name
    : null;

  return (
    <div className="flex flex-col gap-(--space-3)">
      <LineCard selected={selected} onFieldChange={onFieldChange} />

      <div className="flex flex-col">
        <Section
          id="theme"
          title={m.rail_theme()}
          open={open.has('theme')}
          onToggle={toggle}
        >
          <div
            className="grid grid-cols-2 gap-[6px]"
            role="group"
            aria-label={m.rail_theme()}
          >
            {(Object.keys(THEMES) as ThemeId[]).map((id) => (
              <ThemeCard
                key={id}
                id={id}
                onApply={() => onStyleChange(applyTheme(style, id))}
              />
            ))}
          </div>
        </Section>

        <Section
          id="typography"
          title={m.rail_typography()}
          summary={
            headingFont
              ? `${DOCUMENT_FONTS[style.font].name} · ${headingFont}`
              : DOCUMENT_FONTS[style.font].name
          }
          open={open.has('typography')}
          onToggle={toggle}
        >
          <Field label={m.rail_body_font()}>
            <FontPicker
              label={m.rail_body_font()}
              value={style.font}
              onChange={(font) => font && onStyleChange({ ...style, font })}
            />
          </Field>
          <Field label={m.rail_heading_font()}>
            <FontPicker
              label={m.rail_heading_font()}
              value={style.headingFont}
              sameLabel={m.rail_heading_font_same()}
              onChange={(font) => set('headingFont', font)}
            />
          </Field>
          <Field label={m.rail_case()}>
            <Segmented<HeadingCaseId>
              label={m.rail_case()}
              value={style.headingCase}
              defaultLabel={m.rail_default()}
              choices={[
                {
                  id: 'normal',
                  name: m.rail_heading_case_normal(),
                  face: 'Aa',
                },
                { id: 'upper', name: m.rail_heading_case_upper(), face: 'AA' },
                {
                  id: 'smallcaps',
                  name: m.rail_heading_case_smallcaps(),
                  face: (
                    <span className="[font-variant-caps:small-caps]">Aa</span>
                  ),
                },
              ]}
              onChange={(v) => set('headingCase', v)}
            />
          </Field>
          <Field label={m.rail_weight()}>
            <Segmented<HeadingWeightId>
              label={m.rail_weight()}
              value={style.headingWeight}
              defaultLabel={m.rail_default()}
              choices={[
                {
                  id: 'regular',
                  name: m.rail_heading_weight_regular(),
                  face: <span className="font-normal">{m.rail_regular()}</span>,
                },
                {
                  id: 'bold',
                  name: m.rail_heading_weight_bold(),
                  face: <span className="font-bold">{m.rail_bold()}</span>,
                },
              ]}
              onChange={(v) => set('headingWeight', v)}
            />
          </Field>
        </Section>

        <Section
          id="size"
          title={m.rail_size()}
          summary={`${Math.round(style.scale * 100)}%`}
          open={open.has('size')}
          onToggle={toggle}
        >
          <Stepper
            label={m.rail_size_overall()}
            value={style.scale}
            min={SCALE_MIN}
            max={SCALE_MAX}
            step={SCALE_STEP}
            smallerLabel={m.rail_smaller()}
            largerLabel={m.rail_larger()}
            onChange={(v) =>
              onStyleChange({ ...style, scale: normalizeScale(v) })
            }
          />
          <div className="my-[2px] h-px bg-(--color-border)" aria-hidden />
          {roleSizes.map((role) => (
            <Stepper
              key={role.key}
              label={role.label}
              value={style[role.key] ?? ROLE_SIZE_DEFAULT}
              min={ROLE_SIZE_MIN}
              max={ROLE_SIZE_MAX}
              step={ROLE_SIZE_STEP}
              smallerLabel={m.rail_size_smaller_role({ role: role.label })}
              largerLabel={m.rail_size_larger_role({ role: role.label })}
              onChange={(v) => {
                const next = normalizeRoleSize(v);
                set(role.key, next === ROLE_SIZE_DEFAULT ? undefined : next);
              }}
            />
          ))}
          <Reveal open={sized}>
            <button
              type="button"
              className="mt-[2px] self-start rounded-[var(--radius-sm,_0.375rem)] border-0 bg-transparent px-1 py-[2px] text-[length:0.75rem] text-(--color-accent-ink) cursor-pointer hover:underline"
              onClick={() => {
                let next = style;
                for (const r of roleSizes)
                  next = withPreset(next, r.key, undefined);
                onStyleChange(next);
              }}
            >
              {m.rail_size_reset()}
            </button>
          </Reveal>
        </Section>

        <Section
          id="spacing"
          title={m.rail_spacing_group()}
          summary={densityName(style.density ?? 'normal')}
          open={open.has('spacing')}
          onToggle={toggle}
        >
          <Field label={m.rail_letter_spacing()}>
            <Segmented<LetterSpacingId>
              label={m.rail_letter_spacing()}
              value={style.tracking}
              defaultLabel={m.rail_default()}
              choices={[
                { id: 'tight', name: m.rail_tracking_tight() },
                { id: 'wide', name: m.rail_tracking_wide() },
              ]}
              onChange={(v) => set('tracking', v)}
            />
          </Field>
          <Field label={m.rail_line_height()}>
            <Segmented<LineHeightId>
              label={m.rail_line_height()}
              value={style.leading}
              defaultLabel={m.rail_default()}
              choices={[
                { id: 'compact', name: m.rail_leading_compact() },
                { id: 'relaxed', name: m.rail_leading_relaxed() },
                { id: 'airy', name: m.rail_leading_airy() },
              ]}
              onChange={(v) => set('leading', v)}
            />
          </Field>
          <Field label={m.rail_section_spacing()}>
            <Segmented<DensityId>
              label={m.rail_line_spacing()}
              value={style.density ?? 'normal'}
              choices={(Object.keys(DENSITIES) as DensityId[]).map((id) => ({
                id,
                name: densityName(id),
              }))}
              onChange={(v) => onStyleChange({ ...style, density: v })}
            />
          </Field>
        </Section>

        <Section
          id="colors"
          title={m.rail_colors()}
          summary={
            <span className="flex gap-[3px]" aria-hidden>
              <Dot hex={INK_COLORS[style.ink].hex} />
              {style.accent && <Dot hex={INK_COLORS[style.accent].hex} />}
            </span>
          }
          open={open.has('colors')}
          onToggle={toggle}
        >
          <InlineField label={m.rail_text()}>
            <ColorSelect
              label={m.rail_doc_colour()}
              value={style.ink}
              onChange={(ink) => ink && onStyleChange({ ...style, ink })}
            />
          </InlineField>
          <InlineField label={m.rail_accent()}>
            <ColorSelect
              label={m.rail_accent_colour()}
              value={style.accent}
              defaultLabel={m.rail_color_default()}
              onChange={(accent) => set('accent', accent)}
            />
          </InlineField>
        </Section>

        {language && onLanguageChange && (
          <Section
            id="document"
            title={m.rail_document_group()}
            summary={LOCALE_NAMES[language]}
            open={open.has('document')}
            onToggle={toggle}
          >
            <InlineField label={m.rail_language()}>
              <select
                className="h-9 w-full rounded-[var(--radius-sm,_0.375rem)] border border-(--color-border) bg-(--color-surface) px-(--space-2) text-[length:0.8125rem] text-(--color-text) cursor-pointer focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)"
                aria-label={m.rail_language()}
                value={language}
                onChange={(e) => onLanguageChange(e.target.value as Locale)}
              >
                {locales.map((code) => (
                  <option key={code} value={code} lang={code}>
                    {LOCALE_NAMES[code]}
                  </option>
                ))}
              </select>
            </InlineField>
          </Section>
        )}
      </div>
    </div>
  );
}

/* ── Structure ─────────────────────────────────────────────────────────────── */

type SectionId =
  'theme' | 'typography' | 'size' | 'spacing' | 'colors' | 'document';

/**
 * One collapsible section. The header names it and shows its current value;
 * the body opens and closes by animating its height, so nothing below jumps.
 */
function Section({
  id,
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  id: SectionId;
  title: string;
  summary?: ReactNode;
  open: boolean;
  onToggle: (id: SectionId) => void;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="border-b border-(--color-border) last:border-b-0"
    >
      <h2 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          className="group flex w-full items-center gap-(--space-2) border-0 bg-transparent py-(--space-3) text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[2px] rounded-[var(--radius-sm,_0.375rem)]"
          onClick={() => onToggle(id)}
        >
          <span className="text-[length:0.875rem] font-semibold tracking-[-0.01em] text-(--color-text)">
            {title}
          </span>
          <span className="ml-auto min-w-0 truncate text-[length:0.75rem] text-(--color-text-subtle)">
            {summary}
          </span>
          <IconChevronDown
            size={15}
            aria-hidden
            className="shrink-0 text-(--color-text-subtle) [transition:transform_var(--dur-base)_var(--ease-out)] group-aria-expanded:rotate-180 motion-reduce:[transition:none]"
          />
        </button>
      </h2>
      <Reveal open={open}>
        <div className="flex flex-col gap-(--space-3) pb-(--space-4) pt-[2px]">
          {children}
        </div>
      </Reveal>
    </section>
  );
}

/**
 * Shows and hides its children by animating their height. Closed content is
 * `inert`: still in the page for the animation, out of the tab order.
 */
function Reveal({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div
      className="grid grid-rows-[0fr] opacity-0 [transition:grid-template-rows_var(--dur-base)_var(--ease-out),_opacity_var(--dur-base)_var(--ease-out)] data-open:grid-rows-[1fr] data-open:opacity-100 motion-reduce:[transition:none]"
      data-open={open ? '' : undefined}
      inert={!open}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

/** A control with its label above it. */
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-[6px]">
      <span className="text-[length:0.75rem] font-medium text-(--color-text-muted)">
        {label}
      </span>
      {children}
    </div>
  );
}

/** A control beside its label, for the short ones. */
function InlineField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-(--space-2)">
      <span className="text-[length:0.75rem] font-medium text-(--color-text-muted)">
        {label}
      </span>
      {children}
    </div>
  );
}

const Dot = ({ hex }: { hex: string }) => (
  <span
    className="size-3 rounded-full border border-(--color-border-strong)"
    style={{ background: hex }}
  />
);

/* ── Controls ──────────────────────────────────────────────────────────────── */

interface Choice<T extends string> {
  id: T;
  /** What the button shows; `name` is what it is called. */
  face?: ReactNode;
  name: string;
}

/**
 * Mutually exclusive presets. With `defaultLabel`, the first segment is
 * "whatever the template says", and choosing it removes the preset.
 */
function Segmented<T extends string>({
  label,
  value,
  choices,
  defaultLabel,
  onChange,
}: {
  label: string;
  value: T | undefined;
  choices: Choice<T>[];
  defaultLabel?: string;
  onChange: (value: T | undefined) => void;
}) {
  const segment =
    'flex-1 min-w-0 h-7 truncate px-[4px] text-[length:0.75rem] font-medium text-(--color-text-muted) cursor-pointer bg-transparent border-0 rounded-[calc(var(--radius-sm,_0.375rem)_-_2px)] [transition:background_var(--dur-fast)_var(--ease-out),_color_var(--dur-fast)_var(--ease-out),_box-shadow_var(--dur-fast)_var(--ease-out)] hover:text-(--color-text) aria-pressed:bg-(--color-surface) aria-pressed:text-(--color-text) aria-pressed:shadow-[0_1px_3px_-1px_oklch(0.4_0.03_60_/_0.35)] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] motion-reduce:[transition:none]';
  return (
    <div
      className="flex w-full gap-[2px] rounded-[var(--radius-sm,_0.375rem)] border border-(--color-border) bg-(--color-surface-2) p-[2px]"
      role="group"
      aria-label={label}
    >
      {defaultLabel && (
        <button
          type="button"
          className={segment}
          aria-pressed={value === undefined}
          onClick={() => onChange(undefined)}
        >
          {defaultLabel}
        </button>
      )}
      {choices.map((c) => (
        <button
          key={c.id}
          type="button"
          className={segment}
          aria-label={c.face ? c.name : undefined}
          title={c.name}
          aria-pressed={value === c.id}
          onClick={() => onChange(c.id)}
        >
          {c.face ?? c.name}
        </button>
      ))}
    </div>
  );
}

/** A bounded percentage with a step either way. */
function Stepper({
  label,
  value,
  min,
  max,
  step,
  smallerLabel,
  largerLabel,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  smallerLabel: string;
  largerLabel: string;
  onChange: (value: number) => void;
}) {
  const btn =
    'grid size-7 place-items-center rounded-[var(--radius-sm,_0.375rem)] border-0 bg-transparent text-(--color-text-muted) cursor-pointer hover:not-disabled:bg-(--color-surface) hover:not-disabled:text-(--color-text) disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)';
  const changed = Math.abs(value - 1) > 0.001;
  return (
    <div className="flex items-center gap-(--space-2)">
      <span className="flex-1 text-[length:0.8125rem] text-(--color-text)">
        {label}
      </span>
      <div
        className="flex items-center rounded-[var(--radius-sm,_0.375rem)] border border-(--color-border) bg-(--color-surface-2) p-[2px]"
        role="group"
        aria-label={m.rail_size_of({ role: label })}
      >
        <button
          type="button"
          className={btn}
          aria-label={smallerLabel}
          disabled={value <= min + 0.001}
          onClick={() => onChange(value - step)}
        >
          <IconMinus size={13} aria-hidden />
        </button>
        <span
          className={cn(
            'min-w-[3rem] text-center text-[length:0.8125rem] [font-variant-numeric:tabular-nums]',
            changed
              ? 'font-semibold text-(--color-accent-ink)'
              : 'text-(--color-text-muted)',
          )}
          aria-live="polite"
        >
          {Math.round(value * 100)}%
        </span>
        <button
          type="button"
          className={btn}
          aria-label={largerLabel}
          disabled={value >= max - 0.001}
          onClick={() => onChange(value + step)}
        >
          <IconPlus size={13} aria-hidden />
        </button>
      </div>
    </div>
  );
}

/**
 * A theme as a card: its typeface drawn in itself, its two colours, its name.
 * A theme is a starting point, not a mode: applying one writes values and
 * nothing records it, so no card stays "on".
 */
function ThemeCard({ id, onApply }: { id: ThemeId; onApply: () => void }) {
  const theme = THEMES[id].style;
  const text = themeText(id);
  const heading = 'headingFont' in theme ? theme.headingFont : theme.font;
  return (
    <button
      type="button"
      aria-label={`${text.name} — ${text.description}`}
      title={text.description}
      className="flex flex-col gap-[6px] rounded-[var(--radius-md,_0.5rem)] border border-(--color-border) bg-(--color-surface) px-(--space-3) py-(--space-2) text-left cursor-pointer [transition:border-color_var(--dur-fast)_var(--ease-out),_box-shadow_var(--dur-fast)_var(--ease-out),_transform_var(--dur-fast)_var(--ease-out)] hover:border-(--color-accent) hover:shadow-[0_4px_12px_-6px_oklch(0.4_0.03_60_/_0.35)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] motion-reduce:[transition:none]"
      onClick={onApply}
    >
      <span className="flex items-center justify-between gap-2" aria-hidden>
        <span
          className="text-[length:1.25rem] leading-none"
          style={{
            fontFamily: DOCUMENT_FONTS[heading].stack,
            color: INK_COLORS[theme.accent].hex,
          }}
        >
          Aa
        </span>
        <span className="flex gap-[3px]">
          <Dot hex={INK_COLORS[theme.ink].hex} />
          <Dot hex={INK_COLORS[theme.accent].hex} />
        </span>
      </span>
      <span className="truncate text-[length:0.8125rem] font-semibold text-(--color-text)">
        {text.name}
      </span>
    </button>
  );
}

/* ── Selected line ─────────────────────────────────────────────────────────── */

const STEPS: { id: FieldStepId; label: () => string; face: string }[] = [
  { id: 'smaller', label: m.rail_step_smaller, face: 'A−' },
  { id: 'larger', label: m.rail_step_larger, face: 'A+' },
];

const TOOL =
  'inline-flex items-center justify-center size-[1.875rem] text-[length:0.8125rem] leading-none text-(--color-text) bg-transparent border-0 rounded-[var(--radius-sm,_0.375rem)] cursor-pointer [transition:background_var(--dur-fast)_var(--ease-out),_color_var(--dur-fast)_var(--ease-out)] hover:bg-(--color-surface) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] aria-pressed:text-(--color-on-accent) aria-pressed:bg-(--color-accent) aria-pressed:hover:bg-(--color-accent) motion-reduce:[transition:none]';

const SERIF =
  "[font-family:Georgia,_'Times_New_Roman',_serif] text-[length:0.9375rem]";

/**
 * The selected line's tools, pinned above the document's style: a selection is
 * the most specific thing on screen, so its controls come first. Formatting
 * applies to the whole field, never to words within it. With nothing selected
 * the card says how to reach them; selecting a line opens them in place.
 */
function LineCard({
  selected,
  onFieldChange,
}: {
  selected: FieldFormat | null;
  onFieldChange: (patch: Partial<Omit<FieldFormat, 'path'>>) => void;
}) {
  /* Kept while the tools fold away, so they close showing what they showed. */
  const last = useRef<FieldFormat | null>(selected);
  if (selected) last.current = selected;
  const shown = selected ?? last.current;

  return (
    <section
      aria-label={m.rail_selected_line()}
      className={cn(
        'rounded-[var(--radius-md,_0.5rem)] border bg-(--color-surface-2) px-(--space-3) py-(--space-2) [transition:border-color_var(--dur-base)_var(--ease-out),_background_var(--dur-base)_var(--ease-out)] motion-reduce:[transition:none]',
        selected
          ? 'border-(--color-accent) bg-(--color-selected)'
          : 'border-transparent',
      )}
    >
      <h2 className="m-0 flex items-center gap-(--space-2) text-[length:0.75rem] font-semibold text-(--color-text)">
        <IconPointer
          size={14}
          aria-hidden
          className="text-(--color-text-subtle)"
        />
        {m.rail_selected_line()}
      </h2>
      <Reveal open={selected === null}>
        <p className="m-0 pt-[4px] text-[length:0.75rem] leading-[1.45] text-(--color-text-subtle)">
          {m.rail_select_line()}
        </p>
      </Reveal>
      <Reveal open={selected !== null}>
        {shown && (
          <div className="flex flex-col gap-[2px] pt-(--space-2)">
            {/* Emphasis and size on one row, placement and colour on the next. */}
            <div className="flex items-center gap-[2px]">
              <button
                type="button"
                className={cn(TOOL, SERIF, 'font-bold')}
                aria-label={m.rail_bold()}
                aria-pressed={shown.bold === true}
                onClick={() => onFieldChange({ bold: !shown.bold })}
              >
                B
              </button>
              <button
                type="button"
                className={cn(TOOL, SERIF, 'italic')}
                aria-label={m.rail_italic()}
                aria-pressed={shown.italic === true}
                onClick={() =>
                  onFieldChange({ italic: shown.italic ? undefined : true })
                }
              >
                I
              </button>
              <button
                type="button"
                className={cn(TOOL, SERIF, 'underline underline-offset-2')}
                aria-label={m.rail_underline()}
                aria-pressed={shown.underline === true}
                onClick={() =>
                  onFieldChange({
                    underline: shown.underline ? undefined : true,
                  })
                }
              >
                U
              </button>
              <Divider />
              {STEPS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={cn(TOOL, 'text-[length:0.75rem] font-semibold')}
                  aria-label={s.label()}
                  title={s.label()}
                  aria-pressed={shown.step === s.id}
                  onClick={() =>
                    onFieldChange({
                      step: shown.step === s.id ? undefined : s.id,
                    })
                  }
                >
                  {s.face}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-[2px]">
              <div
                className="flex gap-[2px]"
                role="group"
                aria-label={m.rail_alignment()}
              >
                {ALIGNMENTS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className={TOOL}
                    aria-label={a.label()}
                    aria-pressed={shown.align === a.id}
                    onClick={() =>
                      onFieldChange({
                        // Pressing the active alignment gives the line back to
                        // the template, which is not the same as left.
                        align: shown.align === a.id ? undefined : a.id,
                      })
                    }
                  >
                    <AlignIcon align={a.id} />
                  </button>
                ))}
              </div>
              <Divider />
              <ColorSelect
                compact
                label={m.rail_line_colour()}
                value={shown.ink}
                defaultLabel={m.rail_color_document()}
                onChange={(ink) => onFieldChange({ ink })}
              />
            </div>
          </div>
        )}
      </Reveal>
    </section>
  );
}

const Divider = () => (
  <span aria-hidden className="mx-[3px] h-4 w-px bg-(--color-border-strong)" />
);

/**
 * The style with one optional preset set, or removed when `value` is
 * undefined: a preset back on the template's default leaves no trace.
 */
function withPreset<K extends keyof DocumentStyle>(
  style: DocumentStyle,
  key: K,
  value: DocumentStyle[K] | undefined,
): DocumentStyle {
  const next: Record<string, unknown> = { ...style };
  if (value === undefined) delete next[key];
  else next[key] = value;
  return next as DocumentStyle;
}
