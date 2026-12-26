import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import type { DocumentStyle, FieldFormat, TemplateId } from '@resumegraph/core';
import type { Locale, Watermark } from '@resumegraph/core';
import type { TemplateClient } from '../../api.js';
import { TemplateRail } from './TemplateRail.js';
import { StylePanel } from './style/StylePanel.js';
import { m } from '../../i18n/index.js';
import { SidePanel } from '@/components/SidePanel';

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

  /** The candidate's own watermark (#169), where the surface can store it. */
  watermark?: Watermark;
  onWatermarkChange?: (watermark: Watermark | null) => void;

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
  watermark,
  onWatermarkChange,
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
          className="sticky top-0 z-2 grid grid-cols-[1fr_1fr] gap-[4px] bg-(--color-surface-2) border-0 rounded-[15px] p-[4px] before:content-[''] before:absolute before:top-[4px] before:left-[4px] before:bottom-[4px] before:w-[calc((100%_-_8px_-_4px)_/_2)] before:bg-white dark:before:bg-(--color-surface-4) before:rounded-[12px] before:shadow-[0_2px_6px_-3px_oklch(0.4_0.03_60_/_0.35)] before:[transition:transform_var(--dur-base)_var(--ease-out)] motion-reduce:before:[transition:none] has-[[role=tab]:nth-child(2)[aria-selected=true]]:before:[transform:translateX(calc(100%+4px))]"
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
        <StylePanel
          style={style}
          onStyleChange={onStyleChange}
          language={language}
          onLanguageChange={onLanguageChange}
          watermark={watermark}
          onWatermarkChange={onWatermarkChange}
          selected={selectedFormat}
          onFieldChange={onFieldChange}
        />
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
