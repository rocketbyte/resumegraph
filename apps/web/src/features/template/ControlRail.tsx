import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  DENSITIES,
  DOCUMENT_FONTS,
  SCALE_MAX,
  SCALE_MIN,
  SCALE_STEP,
  THEMES,
  applyTheme,
  normalizeScale,
  type DensityId,
  type DocumentFontId,
  type DocumentStyle,
  type FieldFormat,
  type FieldStepId,
  type HeadingCaseId,
  type HeadingWeightId,
  type LetterSpacingId,
  type LineHeightId,
  type TemplateId,
  type ThemeId,
} from '@resumegraph/core';
import type { Locale } from '@resumegraph/core';
import type { TemplateClient } from '../../api.js';
import { TemplateRail } from './TemplateRail.js';
import { ALIGNMENTS, AlignIcon, InkSwatches } from './controls.js';
import { densityName, themeText } from '../../i18n/core-text.js';
import { LOCALE_NAMES, locales, m } from '../../i18n/index.js';
import { SidePanel } from '@/components/SidePanel';
import { cn } from '@/lib/utils';

/**
 * The rail: every control that governs how the document looks, in one column
 * beside it.
 *
 * It used to be the template chooser and nothing else, while an action bar above
 * the document carried the rest. That split had gone wrong in both directions —
 * the rail ran out of content a third of the way down, and the bar held two
 * groups that each ended in six identical ink swatches, side by side in one
 * strip, one of them disabled for most of a session. See `editor-control-rail`
 * (#47).
 *
 * **Two tabs, and the tab follows the selection.** #47 built this as stacked
 * sections and argued against tabs; #48 reversed that, because the objection was
 * answerable rather than wrong. A tab hides state and a "this line" tab is blank
 * most of a session — both true, and both stop mattering once selecting a line
 * in the document brings its own tab forward. The rail that resulted from #47
 * was longer than a laptop viewport and pushed the document below the fold,
 * which is the thing tabs are actually for here. See `design.md`, decisions 1
 * and 2.
 *
 * The switch is deliberately **asymmetric**: a change of selection opens Design,
 * choosing a template opens Templates, deselection moves nothing, and a tab the
 * candidate opened by hand holds until the selection changes again — otherwise
 * the tab bar is a control that does not work.
 *
 * The one property this file exists to hold: **a control acting on the document
 * and a control acting on the selected line are never in the same group.** Each
 * sits under a heading naming its scope. What is deliberately NOT claimed is
 * that the two ink rows are never on screen together — while a line is selected
 * they both are, and a test asserting otherwise would be asserting something
 * false. See `design.md`, decision 2.
 */

export interface ControlRailProps {
  templateId: TemplateId;
  onChooseTemplate: (id: TemplateId) => void;
  /** Injectable for tests; defaults to the real fetch-backed client. */
  templateClient?: TemplateClient;

  style: DocumentStyle;
  onStyleChange: (style: DocumentStyle) => void;

  /**
   * The language the document prints in. The control is offered only where the
   * surface can store it.
   */
  language?: Locale;
  onLanguageChange?: (language: Locale) => void;

  /** The formatting of the selected field, or null when nothing is selected. */
  selectedFormat: FieldFormat | null;
  onFieldChange: (patch: Partial<Omit<FieldFormat, 'path'>>) => void;

  /**
   * The screen's own framing of its document — what this document IS, which
   * differs between a tailored resume and the career record. Not the
   * instruction for formatting a line: the rail owns that one.
   */
  note?: ReactNode;

  /**
   * The document's own actions — save and export — carried at the head of the
   * panel, above the controls that govern how the same document looks.
   *
   * A **slot**, not a set of props: the screen owns what the actions ARE (a
   * tailored resume saves an overlay, the career record saves itself) and the
   * panel owns where they SIT. They were portalled into the shell's bar while
   * there was one; there is not, and every other control acting on this
   * document is already here.
   */
  actions?: ReactNode;
}

type Tab = 'templates' | 'style';

/**
 * "Style", not "Design".
 *
 * Two reasons, and the second is a rule rather than a preference. It is the
 * domain's own word — `DocumentStyle` is what these controls write. And
 * `template-editing` requires this surface to be called the **Editor**, never
 * the Designer; a tab labelled "Design" puts that word back on the screen the
 * requirement exists to keep it off, and the test that guards it says so.
 */
const TABS: { id: Tab; label: () => string }[] = [
  { id: 'templates', label: m.rail_tab_templates },
  { id: 'style', label: m.rail_tab_style },
];

export function ControlRail({
  templateId,
  onChooseTemplate,
  templateClient,
  style,
  onStyleChange,
  language,
  onLanguageChange,
  selectedFormat,
  onFieldChange,
  note,
  actions,
}: ControlRailProps) {
  const [tab, setTab] = useState<Tab>('templates');
  const base = useId();

  /*
   * The tab follows a CHANGE of selection — not the presence of one.
   *
   * The distinction is the whole of decision 2. An effect that reads
   * `selectedFormat !== null` re-asserts Design on every render while a line
   * stays selected, so a candidate who deliberately opens Templates is thrown
   * back out of it and the tab bar appears broken. Comparing against the last
   * path fires exactly once per selection, which is exactly when the candidate
   * asked for the controls.
   *
   * Deselection sets the remembered path back to null and moves nothing:
   * clicking the page background is not a request for anything.
   */
  const path = selectedFormat?.path ?? null;
  const lastPath = useRef<string | null>(null);
  useEffect(() => {
    if (path !== null && path !== lastPath.current) setTab('style');
    lastPath.current = path;
  }, [path]);

  const chooseTemplate = (id: TemplateId) => {
    setTab('templates');
    onChooseTemplate(id);
  };

  /** Left/right move between tabs, which is what a tablist owes the keyboard. */
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (delta === 0) return;
    e.preventDefault();
    const i = TABS.findIndex((t) => t.id === tab);
    setTab(TABS[(i + delta + TABS.length) % TABS.length].id);
  };

  return (
    <SidePanel
      className="max-[60rem]:h-auto max-[60rem]:max-h-none max-[60rem]:overflow-visible max-[60rem]:mx-0"
      label={m.rail_label()}
      /*
       * A focus target, so the skip link at the head of the editor can land
       * here. The panel follows the document in the markup — reading order and
       * visual order agree — which puts every editable field in the resume
       * between a keyboard and these controls without it.
       */
      id="document-controls"
      header={
        <div
          className="sticky top-0 z-2 grid grid-cols-[1fr_1fr] gap-[4px] bg-(--color-surface-2) border-0 rounded-[15px] p-[4px] before:content-[''] before:absolute before:top-[4px] before:left-[4px] before:bottom-[4px] before:w-[calc((100%_-_8px_-_4px)_/_2)] before:bg-white before:rounded-[12px] before:shadow-[0_2px_6px_-3px_oklch(0.4_0.03_60_/_0.35)] before:[transition:transform_var(--dur-base)_var(--ease-out)] motion-reduce:before:[transition:none] has-[[role=tab]:nth-child(2)[aria-selected=true]]:before:[transform:translateX(calc(100%+4px))]"
          role="tablist"
          aria-label={m.rail_tabs()}
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`${base}-${t.id}`}
              className="relative z-1 text-[length:13px] font-medium text-(--color-text-muted) cursor-pointer bg-transparent border-0 rounded-[calc(var(--radius-md,_0.5rem)_-_3px)] [transition:background_150ms_ease,_color_150ms_ease] p-[9px] hover:text-(--color-text) aria-selected:text-(--color-accent-ink) aria-selected:font-semibold focus-visible:outline-2 focus-visible:outline-(--color-accent) focus-visible:outline-offset-[1px] motion-reduce:[transition:none]"
              aria-selected={tab === t.id}
              aria-controls={`${base}-${t.id}-panel`}
              tabIndex={tab === t.id ? 0 : -1}
              onKeyDown={onTabKey}
              onClick={() => setTab(t.id)}
            >
              {t.label()}
            </button>
          ))}
        </div>
      }
      footer={actions}
    >
      {/*
       * Both panels stay mounted and the inactive one is hidden, so switching
       * tabs neither remounts the chooser (which would refetch the offered
       * list) nor resizes the column enough to shove the document.
       */}
      <div
        role="tabpanel"
        id={`${base}-templates-panel`}
        aria-labelledby={`${base}-templates`}
        className="flex flex-col gap-(--space-4) data-[panel=templates]:animate-rail-panel-in-left data-[panel=style]:animate-rail-panel-in-right [&[hidden]]:hidden motion-reduce:data-panel:animate-none"
        /* Which side this panel enters from. Templates sits left of Style, so
           each one always arrives from its own side of the tab bar — with two
           tabs the direction is a property of the panel, not of the history. */
        data-panel="templates"
        hidden={tab !== 'templates'}
      >
        <TemplateRail
          selected={templateId}
          onSelect={chooseTemplate}
          client={templateClient}
        />
      </div>

      <div
        role="tabpanel"
        id={`${base}-style-panel`}
        aria-labelledby={`${base}-style`}
        className="flex flex-col gap-(--space-4) data-[panel=templates]:animate-rail-panel-in-left data-[panel=style]:animate-rail-panel-in-right [&[hidden]]:hidden motion-reduce:data-panel:animate-none"
        data-panel="style"
        hidden={tab !== 'style'}
      >
        <ThemeSection style={style} onStyleChange={onStyleChange} />
        <TextSection
          style={style}
          onStyleChange={onStyleChange}
          language={language}
          onLanguageChange={onLanguageChange}
        />
        <HeadingSection style={style} onStyleChange={onStyleChange} />
        <LineSection selected={selectedFormat} onFieldChange={onFieldChange} />
      </div>

      {/*
       * OUTSIDE both panels, and deliberately.
       *
       * This is the screen's framing of its own document — what it IS — and on
       * the career record it carries a link to the thing to do next. Putting it
       * in a panel would hide a call to action behind a tab, which is how the
       * record's "Tailor it to a job" link disappeared the first time this was
       * built. It belongs to the rail, not to either half of it.
       */}
      {note && (
        <p className="text-[length:0.75rem] leading-[1.45] text-(--color-text-subtle) m-0">
          {note}
        </p>
      )}
    </SidePanel>
  );
}

/* ── Shared pieces ────────────────────────────────────────────────────────── */

/**
 * A note the panel keeps folded away: one per section, closed by default, a
 * real disclosure rather than a tooltip, which is unreachable by touch.
 */
function Note({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="contents">
      <button
        type="button"
        className="flex-none w-[1.125rem] h-[1.125rem] text-[length:0.625rem] font-bold italic leading-[1] text-(--color-text-subtle) cursor-pointer bg-transparent border border-(--color-border) rounded-[999px] p-0 hover:text-(--color-accent) hover:border-(--color-accent) aria-expanded:text-(--color-accent) aria-expanded:border-(--color-accent) focus-visible:outline-2 focus-visible:outline-(--color-accent) focus-visible:outline-offset-[1px]"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={() => setOpen((v) => !v)}
      >
        i
      </button>
      <Reveal open={open} className="basis-[100%]">
        <p className="text-[length:0.6875rem] leading-[1.45] text-(--color-text-subtle) m-0 pt-[2px]">
          {children}
        </p>
      </Reveal>
    </div>
  );
}

/**
 * Shows and hides its children by animating their height, so nothing below
 * jumps. Closed content is `inert`: still in the page for the animation, but
 * out of the tab order and the accessibility tree.
 */
function Reveal({
  open,
  className,
  children,
}: {
  open: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'grid grid-rows-[0fr] opacity-0 [transition:grid-template-rows_var(--dur-base)_var(--ease-out),_opacity_var(--dur-base)_var(--ease-out)] data-open:grid-rows-[1fr] data-open:opacity-100 motion-reduce:[transition:none]',
        className,
      )}
      data-open={open ? '' : undefined}
      inert={!open}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

/** A titled group of the panel, with its folded note. */
function Group({
  title,
  about,
  note,
  divided,
  children,
}: {
  title: string;
  about?: string;
  note?: string;
  divided?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        'flex flex-col gap-(--space-3)',
        divided && 'border-t border-t-(--color-border) pt-(--space-4)',
      )}
      aria-label={title}
    >
      <header className="flex flex-wrap items-center gap-(--space-2)">
        <h2 className="m-0 text-[length:0.9375rem] font-semibold tracking-[-0.01em] text-(--color-text)">
          {title}
        </h2>
        {about && note && <Note label={about}>{note}</Note>}
      </header>
      {children}
    </section>
  );
}

/**
 * One labelled control, its label above it. Stacked rather than side by side
 * so a row of presets gets the panel's whole width: beside a label column,
 * "Relaxed" and "Default" were cut to "Rela…" and "Def…".
 */
function Row({
  label,
  id,
  children,
}: {
  label: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-[6px]">
      <span
        id={id}
        className="text-[length:0.6875rem] font-medium text-(--color-text-subtle)"
      >
        {label}
      </span>
      <div className="flex min-w-0 flex-wrap items-center gap-(--space-1)">
        {children}
      </div>
    </div>
  );
}

/* A small square control: a stepper, a toggle, an alignment. */
const FMT_BTN =
  'inline-flex items-center justify-center min-w-[1.875rem] h-[1.875rem] text-[length:0.8125rem] leading-[1] text-(--color-text) bg-(--color-surface-2) border border-(--color-border) rounded-[var(--radius-sm,_0.375rem)] cursor-pointer py-0 px-(--space-2) [transition:background_var(--dur-fast)_var(--ease-out),_color_var(--dur-fast)_var(--ease-out)] hover:not-disabled:bg-(--color-surface-3) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] disabled:text-(--color-text-subtle) disabled:cursor-not-allowed disabled:opacity-[0.55] aria-pressed:text-(--color-on-accent) aria-pressed:bg-(--color-accent) aria-pressed:border-(--color-accent) aria-pressed:hover:not-disabled:bg-(--color-accent) motion-reduce:[transition:none]';

const SELECT =
  'w-full h-[1.875rem] text-[length:0.8125rem] text-(--color-text) bg-(--color-surface-2) border border-(--color-border) rounded-[var(--radius-sm,_0.375rem)] cursor-pointer py-0 px-(--space-2) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px]';

interface Choice<T extends string> {
  id: T;
  /** What the button shows; `name` is what it is called. */
  face?: ReactNode;
  name: string;
}

/**
 * A row of mutually exclusive presets, like a word processor's segmented
 * controls. With `defaultLabel`, the first segment is "whatever the template
 * says", and choosing it removes the preset rather than storing one.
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
    'flex-1 min-w-0 h-[1.625rem] truncate px-[4px] text-[length:0.6875rem] font-medium text-(--color-text-muted) cursor-pointer bg-transparent border-0 rounded-[calc(var(--radius-sm,_0.375rem)_-_2px)] [transition:background_var(--dur-fast)_var(--ease-out),_color_var(--dur-fast)_var(--ease-out),_box-shadow_var(--dur-fast)_var(--ease-out)] hover:text-(--color-text) aria-pressed:bg-(--color-surface) aria-pressed:text-(--color-text) aria-pressed:shadow-[0_1px_3px_-1px_oklch(0.4_0.03_60_/_0.35)] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] motion-reduce:[transition:none]';
  return (
    <div
      className="flex w-full gap-[2px] p-[2px] bg-(--color-surface-2) border border-(--color-border) rounded-[var(--radius-sm,_0.375rem)]"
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

interface StyleSectionProps {
  style: DocumentStyle;
  onStyleChange: (style: DocumentStyle) => void;
}

/**
 * The style with one optional preset set, or removed when `value` is
 * undefined: a preset back on the template's default leaves no trace, so a
 * document that chose none renders exactly as its template defines it.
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

/* ── Theme ────────────────────────────────────────────────────────────────── */

/**
 * Named presets over the whole document — `document-styling` (#36).
 *
 * A theme is a **starting point, not a mode**: applying one writes concrete
 * values and nothing records that a theme was used, so no card stays "on".
 */
function ThemeSection({ style, onStyleChange }: StyleSectionProps) {
  return (
    <Group
      title={m.rail_theme()}
      about={m.rail_theme_about()}
      note={m.rail_theme_note()}
    >
      <div
        className="grid grid-cols-[repeat(4,_1fr)] gap-[4px]"
        role="group"
        aria-label={m.rail_theme()}
      >
        {(Object.keys(THEMES) as ThemeId[]).map((id) => (
          <button
            key={id}
            type="button"
            className="text-[length:0.6875rem] font-semibold text-(--color-text) text-center cursor-pointer bg-(--color-surface) border border-(--color-border) rounded-[var(--radius-md,_0.5rem)] [transition:border-color_150ms_ease,_background_150ms_ease] py-[5px] px-[2px] hover:border-(--color-accent) hover:bg-(--color-surface-2) focus-visible:outline-2 focus-visible:outline-(--color-accent) focus-visible:outline-offset-[1px]"
            aria-label={`${themeText(id).name} — ${themeText(id).description}`}
            title={themeText(id).description}
            onClick={() => onStyleChange(applyTheme(style, id))}
          >
            {themeText(id).name}
          </button>
        ))}
      </div>
    </Group>
  );
}

/* ── Text ─────────────────────────────────────────────────────────────────── */

interface TextSectionProps extends StyleSectionProps {
  language?: Locale;
  onLanguageChange?: (language: Locale) => void;
}

const FONT_IDS = Object.keys(DOCUMENT_FONTS) as DocumentFontId[];

/**
 * What the whole document is set in. Every value is visible without operating
 * anything, and every control is populated from the catalogs in core, so there
 * is no font, ink or size here the domain has not vetted.
 */
function TextSection({
  style,
  onStyleChange,
  language,
  onLanguageChange,
}: TextSectionProps) {
  const scalePct = Math.round(style.scale * 100);
  const setScale = (next: number) =>
    onStyleChange({ ...style, scale: normalizeScale(next) });
  const set = <K extends keyof DocumentStyle>(
    key: K,
    value: DocumentStyle[K] | undefined,
  ) => onStyleChange(withPreset(style, key, value));

  return (
    <Group
      title={m.rail_text()}
      about={m.rail_text_about()}
      note={m.rail_type_note()}
      divided
    >
      {/* Each typeface drawn in itself: choosing a font by its name alone is
          choosing it blind. */}
      <div
        className="grid grid-cols-2 gap-[4px]"
        role="group"
        aria-label={m.rail_font()}
      >
        {FONT_IDS.map((id) => (
          <button
            key={id}
            type="button"
            className="h-[2rem] truncate px-(--space-2) text-left text-[length:0.8125rem] text-(--color-text) cursor-pointer bg-(--color-surface) border border-(--color-border) rounded-[var(--radius-sm,_0.375rem)] [transition:border-color_var(--dur-fast)_var(--ease-out),_background_var(--dur-fast)_var(--ease-out)] hover:border-(--color-border-strong) aria-pressed:border-(--color-accent) aria-pressed:bg-(--color-selected) aria-pressed:text-(--color-accent-ink) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] motion-reduce:[transition:none]"
            style={{ fontFamily: DOCUMENT_FONTS[id].stack }}
            aria-pressed={style.font === id}
            onClick={() => onStyleChange({ ...style, font: id })}
          >
            {DOCUMENT_FONTS[id].name}
          </button>
        ))}
      </div>

      <Row label={m.rail_size()}>
        <div
          className="flex items-center gap-(--space-1)"
          role="group"
          aria-label={m.rail_text_size()}
        >
          <button
            type="button"
            className={FMT_BTN}
            aria-label={m.rail_smaller()}
            disabled={style.scale <= SCALE_MIN}
            onClick={() => setScale(style.scale - SCALE_STEP)}
          >
            −
          </button>
          {/* A percentage because that is what it is: a multiplier on the
              template's own scale, not a point size. */}
          <span
            className="min-w-[3rem] text-[length:0.8125rem] [font-variant-numeric:tabular-nums] text-center text-(--color-text-muted)"
            aria-live="polite"
          >
            {scalePct}%
          </span>
          <button
            type="button"
            className={FMT_BTN}
            aria-label={m.rail_larger()}
            disabled={style.scale >= SCALE_MAX}
            onClick={() => setScale(style.scale + SCALE_STEP)}
          >
            +
          </button>
        </div>
      </Row>

      <Row label={m.rail_letter_spacing()}>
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
      </Row>

      <Row label={m.rail_line_height()}>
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
      </Row>

      <Row label={m.rail_spacing()}>
        <Segmented<DensityId>
          label={m.rail_line_spacing()}
          value={style.density ?? 'normal'}
          choices={(Object.keys(DENSITIES) as DensityId[]).map((id) => ({
            id,
            name: densityName(id),
          }))}
          onChange={(v) => onStyleChange({ ...style, density: v })}
        />
      </Row>

      <Row label={m.rail_colour()}>
        <InkSwatches
          label={m.rail_doc_colour()}
          value={style.ink}
          onSelect={(ink) => onStyleChange({ ...style, ink })}
        />
      </Row>

      <Row label={m.rail_accent()}>
        <InkSwatches
          label={m.rail_accent_colour()}
          value={style.accent}
          clearable
          onSelect={(accent) =>
            set('accent', style.accent === accent ? undefined : accent)
          }
        />
      </Row>

      {language && onLanguageChange && (
        <Row label={m.rail_language()} id="rail-language">
          <select
            className={SELECT}
            aria-labelledby="rail-language"
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as Locale)}
          >
            {locales.map((code) => (
              <option key={code} value={code} lang={code}>
                {LOCALE_NAMES[code]}
              </option>
            ))}
          </select>
        </Row>
      )}
    </Group>
  );
}

/* ── Headings ─────────────────────────────────────────────────────────────── */

/**
 * How the name and the section headings are set. Every control starts on the
 * template's own choice and stores nothing until changed; the words themselves
 * are never rewritten, so case is presentation and ATS extraction reads the
 * heading as typed.
 */
function HeadingSection({ style, onStyleChange }: StyleSectionProps) {
  const set = <K extends keyof DocumentStyle>(
    key: K,
    value: DocumentStyle[K] | undefined,
  ) => onStyleChange(withPreset(style, key, value));

  return (
    <Group
      title={m.rail_headings()}
      about={m.rail_headings_about()}
      note={m.rail_headings_note()}
      divided
    >
      <Row label={m.rail_font()} id="rail-heading-font">
        <select
          className={SELECT}
          aria-labelledby="rail-heading-font"
          value={style.headingFont ?? ''}
          style={
            style.headingFont
              ? { fontFamily: DOCUMENT_FONTS[style.headingFont].stack }
              : undefined
          }
          onChange={(e) =>
            set(
              'headingFont',
              (e.target.value || undefined) as DocumentFontId | undefined,
            )
          }
        >
          <option value="">{m.rail_heading_font_same()}</option>
          {FONT_IDS.map((id) => (
            <option
              key={id}
              value={id}
              style={{ fontFamily: DOCUMENT_FONTS[id].stack }}
            >
              {DOCUMENT_FONTS[id].name}
            </option>
          ))}
        </select>
      </Row>

      <Row label={m.rail_case()}>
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
              face: <span className="[font-variant-caps:small-caps]">Aa</span>,
            },
          ]}
          onChange={(v) => set('headingCase', v)}
        />
      </Row>

      <Row label={m.rail_weight()}>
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
      </Row>
    </Group>
  );
}

/* ── Selected line ────────────────────────────────────────────────────────── */

interface LineSectionProps {
  selected: FieldFormat | null;
  onFieldChange: (patch: Partial<Omit<FieldFormat, 'path'>>) => void;
}

const STEPS: { id: FieldStepId; label: () => string; face: string }[] = [
  { id: 'smaller', label: m.rail_step_smaller, face: 'A−' },
  { id: 'larger', label: m.rail_step_larger, face: 'A+' },
];

/**
 * How the selected line differs from the document.
 *
 * Present but empty rather than disabled: with nothing selected the section
 * keeps its heading and says how to reach its controls; selecting a line
 * opens them in place, animated, so nothing below jumps. Formatting applies to
 * the whole field, never to words within it, so the stored resume stays
 * exactly the strings it holds.
 */
function LineSection({ selected, onFieldChange }: LineSectionProps) {
  /*
   * The last selection is kept while the controls fold away, so they close
   * showing what they showed rather than collapsing around nothing.
   */
  const last = useRef<FieldFormat | null>(selected);
  if (selected) last.current = selected;
  const shown = selected ?? last.current;

  return (
    <Group
      title={m.rail_selected_line()}
      about={m.rail_line_about()}
      note={m.rail_line_note()}
      divided
    >
      {/* One child of the group, so the folded half takes no gap. */}
      <div>
        <Reveal open={selected === null}>
          <p className="text-[length:0.75rem] leading-[1.45] text-(--color-text-subtle) m-0">
            {m.rail_select_line()}
          </p>
        </Reveal>

        <Reveal open={selected !== null}>
          {shown && (
            <div className="flex flex-col gap-(--space-3) pt-[2px]">
              <Row label={m.rail_style()}>
                <button
                  type="button"
                  className={cn(
                    FMT_BTN,
                    "[font-family:Georgia,_'Times_New_Roman',_serif] text-[length:0.9375rem] font-bold",
                  )}
                  aria-label={m.rail_bold()}
                  aria-pressed={shown.bold === true}
                  onClick={() => onFieldChange({ bold: !shown.bold })}
                >
                  B
                </button>
                <button
                  type="button"
                  className={cn(
                    FMT_BTN,
                    "[font-family:Georgia,_'Times_New_Roman',_serif] text-[length:0.9375rem] italic",
                  )}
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
                  className={cn(
                    FMT_BTN,
                    "[font-family:Georgia,_'Times_New_Roman',_serif] text-[length:0.9375rem] underline underline-offset-2",
                  )}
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
                <span
                  aria-hidden
                  className="mx-[2px] h-[1.125rem] w-px bg-(--color-border)"
                />
                {STEPS.map((step) => (
                  <button
                    key={step.id}
                    type="button"
                    className={cn(
                      FMT_BTN,
                      'text-[length:0.75rem] font-semibold',
                    )}
                    aria-label={step.label()}
                    title={step.label()}
                    aria-pressed={shown.step === step.id}
                    onClick={() =>
                      onFieldChange({
                        step: shown.step === step.id ? undefined : step.id,
                      })
                    }
                  >
                    {step.face}
                  </button>
                ))}
              </Row>

              <Row label={m.rail_alignment()}>
                <div
                  className="flex gap-[2px]"
                  role="group"
                  aria-label={m.rail_alignment()}
                >
                  {ALIGNMENTS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      className={FMT_BTN}
                      aria-label={a.label()}
                      aria-pressed={shown.align === a.id}
                      onClick={() =>
                        onFieldChange({
                          // Pressing the active alignment clears it, returning
                          // the line to whatever the template says — which is
                          // not the same as left.
                          align: shown.align === a.id ? undefined : a.id,
                        })
                      }
                    >
                      <AlignIcon align={a.id} />
                    </button>
                  ))}
                </div>
              </Row>

              <Row label={m.rail_colour()}>
                <InkSwatches
                  label={m.rail_line_colour()}
                  value={shown.ink}
                  clearable
                  onSelect={(ink) =>
                    onFieldChange({ ink: shown.ink === ink ? undefined : ink })
                  }
                />
              </Row>
            </div>
          )}
        </Reveal>
      </div>
    </Group>
  );
}
