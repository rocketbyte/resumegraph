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
  isAppendEdit,
  isSectionEdit,
  normalizeScale,
  type DensityId,
  type DocumentFontId,
  type DocumentStyle,
  type FieldFormat,
  type ResumeEdits,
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
  /**
   * Experience entries that are no longer in reverse-chronological order.
   *
   * Derived by the caller from the presented resume, through the one pure check
   * in `libs/core`, so the editor and any later reviewer read one definition of
   * what "out of order" means.
   */
  outOfOrder?: readonly number[];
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
   * differs between a tailored resume and the career record.
   *
   * Deliberately NOT the instruction for formatting a line: that one is the
   * same on every screen because it describes this rail, so the rail owns it
   * and states it where the controls appear.
   */
  /** The document's structural operations, and how to change them. */
  structural?: ResumeEdits;
  onStructuralChange?: (structural: ResumeEdits) => void;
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

/* A small control in the style panel: a stepper, a toggle, an alignment. */
const FMT_BTN =
  'inline-flex items-center justify-center min-w-[1.875rem] h-[1.875rem] text-[length:0.8125rem] leading-[1] text-(--color-text) bg-(--color-surface-2) border border-(--color-border) rounded-[var(--radius-sm,_0.375rem)] cursor-pointer py-0 px-(--space-2) hover:not-disabled:bg-(--color-surface-3) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] disabled:text-(--color-text-subtle) disabled:cursor-not-allowed disabled:opacity-[0.55] aria-pressed:text-(--color-on-accent) aria-pressed:bg-(--color-accent) aria-pressed:border-(--color-accent)';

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
  outOfOrder,
  templateId,
  onChooseTemplate,
  templateClient,
  style,
  onStyleChange,
  language,
  onLanguageChange,
  selectedFormat,
  onFieldChange,
  structural,
  onStructuralChange,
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
        <TypeSection
          style={style}
          onStyleChange={onStyleChange}
          language={language}
          onLanguageChange={onLanguageChange}
        />
        <LineSection selected={selectedFormat} onFieldChange={onFieldChange} />
        {/*
         * Structural authoring, in the same panel as the rest of the document's
         * controls. Rendered only when the surface supplied a way to change it,
         * so a read-only preview shows no authoring affordance at all.
         */}
        {onStructuralChange && (
          <section className="rail__group" aria-label={m.rail_add_label()}>
            <AuthoringGroup
              structural={structural ?? []}
              onStructuralChange={onStructuralChange}
            />
          </section>
        )}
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

/* ── Base theme ───────────────────────────────────────────────────────────── */

/**
 * A note the panel keeps folded away.
 *
 * Every section here used to carry a `rail__lede` under its heading and some a
 * `rail__hint` under its controls, and together they were more of the panel's
 * height than the controls were: five paragraphs of prose to eight rows of
 * things a candidate can press. None of it is wrong and none of it is needed
 * twice — it explains a control the first time you meet it, then repeats itself
 * on every visit for the rest of the document's life.
 *
 * So it is one affordance per section, closed by default, `aria-expanded` and a
 * real disclosure rather than a tooltip: a tooltip is unreachable by touch and
 * gone the moment you move toward what it describes.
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
      {open && (
        <p className="basis-[100%] text-[length:0.6875rem] leading-[1.45] text-(--color-text-subtle) m-0">
          {children}
        </p>
      )}
    </div>
  );
}

interface StyleSectionProps {
  style: DocumentStyle;
  onStyleChange: (style: DocumentStyle) => void;
}

/**
 * Named presets over the whole document — `document-styling` (#36).
 *
 * A theme is a **starting point, not a mode**. Applying one writes concrete
 * values and nothing records that a theme was used, so a saved document's
 * appearance never depends on a definition that could change after it was
 * saved. The consequence a candidate can see is that no card stays "on" after
 * it is pressed, and that is correct rather than a missing highlight: adjusting
 * the typeface afterwards would make any such highlight a lie.
 */
function ThemeSection({ style, onStyleChange }: StyleSectionProps) {
  return (
    <section
      className="flex flex-col gap-(--space-2)"
      aria-label={m.rail_theme()}
    >
      <header className="flex flex-wrap items-center gap-(--space-2)">
        <h2 className="mt-0 mx-0 mb-(--space-2) text-(length:--text-lg) font-semibold tracking-[-0.01em] text-(--color-text)">
          {m.rail_theme()}
        </h2>
        <Note label={m.rail_theme_about()}>{m.rail_theme_note()}</Note>
      </header>

      {/*
       * Four names on one row rather than four cards two-up.
       *
       * The description under each name was the taller half of the tallest
       * block in the panel, and it described a starting point the candidate is
       * about to overwrite. It is the button's accessible name now, so a screen
       * reader still hears it and a pointer still gets it on hover.
       */}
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
    </section>
  );
}

/* ── Type ─────────────────────────────────────────────────────────────────── */

interface TypeSectionProps {
  style: DocumentStyle;
  onStyleChange: (style: DocumentStyle) => void;
  language?: Locale;
  onLanguageChange?: (language: Locale) => void;
}

/**
 * What the whole document is set in.
 *
 * Its current values are always visible WITHIN this tab, so a candidate reading
 * the Design panel can see what the document is set in without operating
 * anything. #47 could say that of the whole rail; behind a tab it is one click,
 * which decision 1 records as the price of the reversal rather than leaving it
 * to be rediscovered.
 *
 * Every control is populated from the catalogs in `@resumegraph/core`, so there is no
 * font, ink or size here the domain has not vetted — a candidate cannot express
 * a document the product would have to disown.
 */
function TypeSection({
  style,
  onStyleChange,
  language,
  onLanguageChange,
}: TypeSectionProps) {
  const scalePct = Math.round(style.scale * 100);
  const setScale = (next: number) =>
    onStyleChange({ ...style, scale: normalizeScale(next) });

  return (
    <section
      className="flex flex-col gap-(--space-2)"
      aria-label={m.rail_type()}
    >
      <header className="flex flex-wrap items-center gap-(--space-2)">
        <h2 className="mt-0 mx-0 mb-(--space-2) text-(length:--text-lg) font-semibold tracking-[-0.01em] text-(--color-text)">
          {m.rail_document()}
        </h2>
        <Note label={m.rail_type_about()}>{m.rail_type_note()}</Note>
      </header>

      <div className="flex gap-(--space-2) items-center [&>:not([data-slot=row-label])]:min-w-0 [&>:not([data-slot=row-label],[data-slot=fmt-btn])]:flex-1">
        <span
          data-slot="row-label"
          className="flex-none w-[4.25rem] text-[length:0.75rem] text-(--color-text-subtle)"
          id="rail-typeface"
        >
          {m.rail_font()}
        </span>
        <select
          className="h-[1.875rem] text-[length:0.8125rem] text-(--color-text) bg-(--color-surface-2) border border-(--color-border) rounded-[var(--radius-sm,_0.375rem)] cursor-pointer py-0 px-(--space-2) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px]"
          aria-labelledby="rail-typeface"
          value={style.font}
          onChange={(e) =>
            onStyleChange({ ...style, font: e.target.value as DocumentFontId })
          }
        >
          {Object.entries(DOCUMENT_FONTS).map(([id, font]) => (
            <option key={id} value={id} style={{ fontFamily: font.stack }}>
              {font.name}
            </option>
          ))}
        </select>
      </div>

      {language && onLanguageChange && (
        <div className="flex gap-(--space-2) items-center [&>:not([data-slot=row-label])]:min-w-0 [&>:not([data-slot=row-label],[data-slot=fmt-btn])]:flex-1">
          <span
            data-slot="row-label"
            className="flex-none w-[4.25rem] text-[length:0.75rem] text-(--color-text-subtle)"
            id="rail-language"
          >
            {m.rail_language()}
          </span>
          <select
            className="h-[1.875rem] text-[length:0.8125rem] text-(--color-text) bg-(--color-surface-2) border border-(--color-border) rounded-[var(--radius-sm,_0.375rem)] cursor-pointer py-0 px-(--space-2) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px]"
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
        </div>
      )}

      <div className="flex gap-(--space-2) items-center [&>:not([data-slot=row-label])]:min-w-0 [&>:not([data-slot=row-label],[data-slot=fmt-btn])]:flex-1">
        <span
          data-slot="row-label"
          className="flex-none w-[4.25rem] text-[length:0.75rem] text-(--color-text-subtle)"
        >
          {m.rail_size()}
        </span>
        <div
          className="flex items-center gap-(--space-1)"
          role="group"
          aria-label={m.rail_text_size()}
        >
          <button
            type="button"
            data-slot="fmt-btn"
            className={FMT_BTN}
            aria-label={m.rail_smaller()}
            disabled={style.scale <= SCALE_MIN}
            onClick={() => setScale(style.scale - SCALE_STEP)}
          >
            −
          </button>
          {/* Reads as a percentage because that is what it is: a multiplier on
              the template's own scale, not a point size. */}
          <span
            className="min-w-[3rem] text-[length:0.8125rem] [font-variant-numeric:tabular-nums] text-center text-(--color-text-muted)"
            aria-live="polite"
          >
            {scalePct}%
          </span>
          <button
            type="button"
            data-slot="fmt-btn"
            className={FMT_BTN}
            aria-label={m.rail_larger()}
            disabled={style.scale >= SCALE_MAX}
            onClick={() => setScale(style.scale + SCALE_STEP)}
          >
            +
          </button>
        </div>
      </div>

      <div className="flex gap-(--space-2) items-center [&>:not([data-slot=row-label])]:min-w-0 [&>:not([data-slot=row-label],[data-slot=fmt-btn])]:flex-1">
        <span
          data-slot="row-label"
          className="flex-none w-[4.25rem] text-[length:0.75rem] text-(--color-text-subtle)"
        >
          {m.rail_colour()}
        </span>
        <InkSwatches
          label={m.rail_doc_colour()}
          value={style.ink}
          onSelect={(ink) => onStyleChange({ ...style, ink })}
        />
      </div>

      <div className="flex gap-(--space-2) items-center [&>:not([data-slot=row-label])]:min-w-0 [&>:not([data-slot=row-label],[data-slot=fmt-btn])]:flex-1">
        <span
          data-slot="row-label"
          className="flex-none w-[4.25rem] text-[length:0.75rem] text-(--color-text-subtle)"
        >
          {m.rail_spacing()}
        </span>
        <div
          className="flex gap-[2px]"
          role="group"
          aria-label={m.rail_line_spacing()}
        >
          {(Object.keys(DENSITIES) as DensityId[]).map((id) => (
            <button
              key={id}
              type="button"
              data-slot="fmt-btn"
              className={cn(
                FMT_BTN,
                'px-[0.4rem] py-0 text-[length:0.6875rem] leading-[1]',
              )}
              aria-label={densityName(id)}
              aria-pressed={(style.density ?? 'normal') === id}
              onClick={() => onStyleChange({ ...style, density: id })}
            >
              {densityName(id)}
            </button>
          ))}
        </div>
      </div>

      {/*
       * Accent had a section of its own — heading, lede and a row of swatches
       * — for one control drawn from the SAME palette as the ink two rows
       * above it. Two headings for two colours of one document was the panel
       * explaining its own structure rather than the document's.
       */}
      <div className="flex gap-(--space-2) items-center [&>:not([data-slot=row-label])]:min-w-0 [&>:not([data-slot=row-label],[data-slot=fmt-btn])]:flex-1">
        <span
          data-slot="row-label"
          className="flex-none w-[4.25rem] text-[length:0.75rem] text-(--color-text-subtle)"
        >
          {m.rail_accent()}
        </span>
        <InkSwatches
          label={m.rail_accent_colour()}
          value={style.accent}
          onSelect={(accent) => onStyleChange({ ...style, accent })}
        />
      </div>
    </section>
  );
}

/* ── This line ────────────────────────────────────────────────────────────── */

/**
 * The instruction that reveals this section's controls.
 *
 * The rail's own words, not a screen's: it describes how THIS rail works, so it
 * is the same sentence everywhere and belongs to the component that is true of.
 */
const selectALine = () => m.rail_select_line();

interface LineSectionProps {
  selected: FieldFormat | null;
  onFieldChange: (patch: Partial<Omit<FieldFormat, 'path'>>) => void;
}

/**
 * How the selected line differs from the document.
 *
 * **Present but empty rather than disabled.** The bar showed a greyed group,
 * which is honest and teaches — a candidate can see the controls exist before
 * knowing how to reach them — and simply deleting it would have thrown that
 * away. So the section keeps its heading and carries, in place of its controls,
 * the sentence that reveals them. That is also what let the instructional line
 * above the document be deleted: it now answers the question at the moment it
 * is asked. See `design.md`, decision 3.
 */
function LineSection({ selected, onFieldChange }: LineSectionProps) {
  return (
    <section
      className="flex flex-col gap-(--space-2) border-t border-t-(--color-border) pt-(--space-3)"
      aria-label={m.rail_selected_line()}
      data-active={selected !== null ? '' : undefined}
    >
      <header className="flex flex-wrap items-center gap-(--space-2)">
        <h2 className="mt-0 mx-0 mb-(--space-2) text-(length:--text-lg) font-semibold tracking-[-0.01em] text-(--color-text)">
          {m.rail_selected_line()}
        </h2>
        {/*
         * The one lede that stays drawn, because it is not an explanation: it
         * says whether this section is live. The note beside it carries what IS
         * an explanation, in the same place the other two sections keep theirs
         * — a disclosure at the foot of the panel read as a stray mark.
         */}
        <Note label={m.rail_line_about()}>{m.rail_line_note()}</Note>
        <p className="basis-[100%] text-[length:0.6875rem] leading-[1.4] text-(--color-text-subtle) m-0">
          {selected === null
            ? m.rail_nothing_selected()
            : m.rail_line_overrides()}
        </p>
      </header>

      {selected === null ? (
        <p className="text-[length:0.75rem] leading-[1.45] text-(--color-text-subtle) m-0">
          {selectALine()}
        </p>
      ) : (
        <>
          {/*
           * No link control here, and that is a narrowing rather than an
           * omission.
           *
           * It used to lead this section, on the argument that a link is
           * CONTENT where the rest is decoration. That argument was right and
           * is the reason it moved: a link IS content, so it belongs to the
           * resume's `links[]` and is edited on the link itself, in the popover
           * `LinkField` opens. Offering a second way to attach an address —
           * to arbitrary selected text, stored as a per-field FORMAT — was two
           * answers to one question, and the two could disagree about the same
           * field. `EditableText` had to rank them (`href ?? format?.href`),
           * which is the shape of a rule that exists because a model has two
           * homes for one fact.
           *
           * `FieldFormat.href` is still READ, for documents that were formatted
           * while this control existed. Nothing writes one any more.
           */}
          {/*
           * Emphasis and alignment share a row. They were a row each, labelled
           * with a word longer than the control it introduced — and both answer
           * the same question, which is how this line should be set.
           */}
          <div className="flex gap-(--space-2) items-center [&>:not([data-slot=row-label])]:min-w-0 [&>:not([data-slot=row-label],[data-slot=fmt-btn])]:flex-1">
            <span
              data-slot="row-label"
              className="flex-none w-[4.25rem] text-[length:0.75rem] text-(--color-text-subtle)"
            >
              {m.rail_style()}
            </span>
            <button
              type="button"
              data-slot="fmt-btn"
              className={cn(
                FMT_BTN,
                "[font-family:Georgia,_'Times_New_Roman',_serif] text-[length:0.9375rem] leading-[1] font-bold",
              )}
              aria-label={m.rail_bold()}
              aria-pressed={selected.bold === true}
              onClick={() => onFieldChange({ bold: !selected.bold })}
            >
              B
            </button>
            <div
              className="flex gap-[2px]"
              role="group"
              aria-label={m.rail_alignment()}
            >
              {ALIGNMENTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  data-slot="fmt-btn"
                  className={FMT_BTN}
                  aria-label={a.label()}
                  aria-pressed={selected.align === a.id}
                  onClick={() =>
                    onFieldChange({
                      // Pressing the active alignment clears it, returning the
                      // line to whatever the template says — which is not the
                      // same as left, and is not otherwise reachable.
                      align: selected.align === a.id ? undefined : a.id,
                    })
                  }
                >
                  <AlignIcon align={a.id} />
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-(--space-2) items-center [&>:not([data-slot=row-label])]:min-w-0 [&>:not([data-slot=row-label],[data-slot=fmt-btn])]:flex-1">
            <span
              data-slot="row-label"
              className="flex-none w-[4.25rem] text-[length:0.75rem] text-(--color-text-subtle)"
            >
              {m.rail_colour()}
            </span>
            <InkSwatches
              label={m.rail_line_colour()}
              value={selected.ink}
              clearable
              onSelect={(ink) =>
                onFieldChange({ ink: selected.ink === ink ? undefined : ink })
              }
            />
          </div>
        </>
      )}
    </section>
  );
}

/**
 * Adding to the document: three NAMED ACTIONS, and nothing else.
 *
 * Deliberately not a palette and not drag-and-drop. The set of documents a
 * candidate can produce has to stay exactly the set the templates can render,
 * and a button that appends a known shape guarantees that where a drop target
 * cannot. `LOCKED_RULES` is unchanged on every node, including the ones these
 * actions create — see `editor-structural-authoring`, decision 4.
 *
 * Removal is offered only for what these actions added. The score, the
 * requirement audit and `still_missing[]` are all derived against the writer's
 * resume, so a control that deleted a grounded role would leave a document
 * those figures no longer describe. Correcting such a role is ordinary editing;
 * removing it is the operation that is refused.
 */
function AuthoringGroup({
  structural,
  onStructuralChange,
  outOfOrder = [],
}: {
  structural: ResumeEdits;
  onStructuralChange: (next: ResumeEdits) => void;
  /** Experience entries that are not in reverse-chronological order. */
  outOfOrder?: readonly number[];
}) {
  /* Minted here, so an addition survives the writer producing a new resume. */
  const mint = () =>
    `add-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  /*
   * SECTIONS only. An entry the candidate added is removed where it is drawn,
   * beside the entry itself — `document-collections` (#57) put every
   * collection's controls in the document — so listing them here as well would
   * be a second, distant route to the same operation.
   */
  const added = structural.filter(isSectionEdit);

  function addSection() {
    onStructuralChange([
      ...structural,
      {
        kind: 'section',
        ref: mint(),
        heading: m.rail_new_section(),
        author: 'candidate',
        entries: [
          { title: m.rail_new_title(), bullets: [m.rail_new_bullet()] },
        ],
      },
    ]);
  }

  function remove(ref: string) {
    /*
     * Dropped by removing the addition itself rather than by recording a
     * `drop`: the entry was never anywhere but this overlay, so deleting it
     * leaves no trace to reconcile. A `drop` exists for an addition that has
     * already been saved and read back.
     */
    onStructuralChange(
      structural.filter(
        (edit) =>
          !((isAppendEdit(edit) || isSectionEdit(edit)) && edit.ref === ref),
      ),
    );
  }

  return (
    <>
      <div className="flex gap-(--space-2) items-center [&>:not([data-slot=row-label])]:min-w-0 [&>:not([data-slot=row-label],[data-slot=fmt-btn])]:flex-1">
        <span
          data-slot="row-label"
          className="flex-none w-[4.25rem] text-[length:0.75rem] text-(--color-text-subtle)"
        >
          {m.rail_add()}
        </span>
        <div
          className="flex flex-wrap gap-(--space-1) flex-1"
          role="group"
          aria-label={m.rail_add_label()}
        >
          <button
            type="button"
            className="flex-1 border border-(--color-border-strong) rounded-(--radius-md) bg-(--color-surface) text-inherit text-(length:--text-xs) font-medium cursor-pointer whitespace-nowrap p-(--space-2) hover:border-(--color-accent) hover:text-(--color-accent)"
            onClick={addSection}
          >
            {m.rail_section()}
          </button>
        </div>
      </div>

      {added.length > 0 && (
        <ul className="grid gap-(--space-1) list-none p-0 mt-(--space-2) mr-0 mb-0 ml-0">
          {added.map((edit) => {
            const ref = (edit as { ref: string }).ref;
            const label = edit.heading;
            return (
              <li
                key={ref}
                className="flex items-center justify-between gap-(--space-2) rounded-(--radius-sm) bg-(--color-surface-2) text-(length:--text-xs) py-(--space-1) px-(--space-2)"
              >
                <span className="overflow-hidden text-ellipsis whitespace-nowrap">
                  {label}
                </span>
                <button
                  type="button"
                  className="flex-none border-0 bg-transparent text-[var(--color-danger,_var(--color-warning))] text-(length:--text-xs) cursor-pointer"
                  aria-label={m.rail_remove_label({ label })}
                  onClick={() => remove(ref)}
                >
                  {m.rail_remove()}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {outOfOrder.length > 0 && (
        /*
         * Stated, not refused. The knowledge base requires reverse
         * chronological, so an ordering that contradicts it has a cost the
         * candidate is entitled to know — and it is still their document. The
         * same "permitted with its cost stated" stance the rulebook takes on a
         * custom heading.
         */
        <p
          className="text-[length:0.6875rem] leading-[1.45] text-(--color-text-subtle) m-0"
          data-tone="warn"
          role="status"
        >
          {m.rail_out_of_order()}
        </p>
      )}

      <p className="text-[length:0.6875rem] leading-[1.45] text-(--color-text-subtle) m-0">
        {m.rail_authoring_hint()}
      </p>
    </>
  );
}
