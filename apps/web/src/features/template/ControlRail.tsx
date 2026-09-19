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
} from '@cvgs/core';
import type { TemplateClient } from '../../api.js';
import { SidePanel } from '../../ui/index.js';
import { TemplateRail } from './TemplateRail.js';
import { ALIGNMENTS, AlignIcon, InkSwatches } from './controls.js';
import './designer.css';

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

/**
 * "Style", not "Design".
 *
 * Two reasons, and the second is a rule rather than a preference. It is the
 * domain's own word — `DocumentStyle` is what these controls write. And
 * `template-editing` requires this surface to be called the **Editor**, never
 * the Designer; a tab labelled "Design" puts that word back on the screen the
 * requirement exists to keep it off, and the test that guards it says so.
 */
const TABS: { id: Tab; label: string }[] = [
  { id: 'templates', label: 'Templates' },
  { id: 'style', label: 'Style' },
];

export function ControlRail({
  outOfOrder,
  templateId,
  onChooseTemplate,
  templateClient,
  style,
  onStyleChange,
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
      className="rail"
      label="Document controls"
      /*
       * A focus target, so the skip link at the head of the editor can land
       * here. The panel follows the document in the markup — reading order and
       * visual order agree — which puts every editable field in the resume
       * between a keyboard and these controls without it.
       */
      id="document-controls"
      header={
        <div className="rail__tabs" role="tablist" aria-label="Control panels">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`${base}-${t.id}`}
              className="rail__tab"
              aria-selected={tab === t.id}
              aria-controls={`${base}-${t.id}-panel`}
              tabIndex={tab === t.id ? 0 : -1}
              onKeyDown={onTabKey}
              onClick={() => setTab(t.id)}
            >
              {t.label}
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
        className="rail__panel"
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
        className="rail__panel"
        data-panel="style"
        hidden={tab !== 'style'}
      >
        <ThemeSection style={style} onStyleChange={onStyleChange} />
        <TypeSection style={style} onStyleChange={onStyleChange} />
        <LineSection selected={selectedFormat} onFieldChange={onFieldChange} />
        {/*
         * Structural authoring, in the same panel as the rest of the document's
         * controls. Rendered only when the surface supplied a way to change it,
         * so a read-only preview shows no authoring affordance at all.
         */}
        {onStructuralChange && (
          <section className="rail__group" aria-label="Add to the resume">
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
      {note && <p className="rail__note">{note}</p>}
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
    <div className="rail__info">
      <button
        type="button"
        className="rail__info-btn"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={() => setOpen((v) => !v)}
      >
        i
      </button>
      {open && <p className="rail__info-body">{children}</p>}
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
    <section className="rail__section" aria-label="Base theme">
      <header className="rail__head">
        <h2 className="rail__title">Base theme</h2>
        <Note label="About base themes">
          A starting point, not a mode: applying one writes concrete values, so
          nothing here stays pressed and adjusting the type afterwards cannot
          make a highlight lie.
        </Note>
      </header>

      {/*
       * Four names on one row rather than four cards two-up.
       *
       * The description under each name was the taller half of the tallest
       * block in the panel, and it described a starting point the candidate is
       * about to overwrite. It is the button's accessible name now, so a screen
       * reader still hears it and a pointer still gets it on hover.
       */}
      <div className="rail__themes" role="group" aria-label="Base theme">
        {(Object.keys(THEMES) as ThemeId[]).map((id) => (
          <button
            key={id}
            type="button"
            className="theme-card"
            aria-label={`${THEMES[id].name} — ${THEMES[id].description}`}
            title={THEMES[id].description}
            onClick={() => onStyleChange(applyTheme(style, id))}
          >
            {THEMES[id].name}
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
 * Every control is populated from the catalogs in `@cvgs/core`, so there is no
 * font, ink or size here the domain has not vetted — a candidate cannot express
 * a document the product would have to disown.
 */
function TypeSection({ style, onStyleChange }: TypeSectionProps) {
  const scalePct = Math.round(style.scale * 100);
  const setScale = (next: number) =>
    onStyleChange({ ...style, scale: normalizeScale(next) });

  return (
    <section className="rail__section" aria-label="Type">
      <header className="rail__head">
        <h2 className="rail__title">Document</h2>
        <Note label="About type and spacing">
          Applies to the whole document. Size and spacing are multiples of the
          template’s own, so headings stay larger than body text at every
          setting.
        </Note>
      </header>

      <div className="rail__row">
        <span className="rail__row-label" id="rail-typeface">
          Font
        </span>
        <select
          className="fmt__select"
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

      <div className="rail__row">
        <span className="rail__row-label">Size</span>
        <div className="fmt__stepper" role="group" aria-label="Text size">
          <button
            type="button"
            className="fmt__btn"
            aria-label="Smaller text"
            disabled={style.scale <= SCALE_MIN}
            onClick={() => setScale(style.scale - SCALE_STEP)}
          >
            −
          </button>
          {/* Reads as a percentage because that is what it is: a multiplier on
              the template's own scale, not a point size. */}
          <span className="fmt__scale" aria-live="polite">
            {scalePct}%
          </span>
          <button
            type="button"
            className="fmt__btn"
            aria-label="Larger text"
            disabled={style.scale >= SCALE_MAX}
            onClick={() => setScale(style.scale + SCALE_STEP)}
          >
            +
          </button>
        </div>
      </div>

      <div className="rail__row">
        <span className="rail__row-label">Colour</span>
        <InkSwatches
          label="Document colour"
          value={style.ink}
          onSelect={(ink) => onStyleChange({ ...style, ink })}
        />
      </div>

      <div className="rail__row">
        <span className="rail__row-label">Spacing</span>
        <div className="fmt__segmented" role="group" aria-label="Line spacing">
          {(Object.keys(DENSITIES) as DensityId[]).map((id) => (
            <button
              key={id}
              type="button"
              className="fmt__btn fmt__density"
              aria-label={DENSITIES[id].name}
              aria-pressed={(style.density ?? 'normal') === id}
              onClick={() => onStyleChange({ ...style, density: id })}
            >
              {DENSITIES[id].name}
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
      <div className="rail__row">
        <span className="rail__row-label">Accent</span>
        <InkSwatches
          label="Accent colour"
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
const SELECT_A_LINE = 'Click any line in the document to format it.';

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
      className="rail__section rail__section--line"
      aria-label="Selected line"
      data-active={selected !== null ? '' : undefined}
    >
      <header className="rail__head">
        <h2 className="rail__title">Selected line</h2>
        {/*
         * The one lede that stays drawn, because it is not an explanation: it
         * says whether this section is live. The note beside it carries what IS
         * an explanation, in the same place the other two sections keep theirs
         * — a disclosure at the foot of the panel read as a stray mark.
         */}
        <Note label="About line overrides">
          Press an active colour or alignment again to clear it and return this
          line to the template.
        </Note>
        <p className="rail__lede">
          {selected === null
            ? 'Nothing selected yet.'
            : 'Overrides the document for this line only.'}
        </p>
      </header>

      {selected === null ? (
        <p className="rail__empty">{SELECT_A_LINE}</p>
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
          <div className="rail__row">
            <span className="rail__row-label">Style</span>
            <button
              type="button"
              className="fmt__btn fmt__btn--bold"
              aria-label="Bold"
              aria-pressed={selected.bold === true}
              onClick={() => onFieldChange({ bold: !selected.bold })}
            >
              B
            </button>
            <div className="fmt__segmented" role="group" aria-label="Alignment">
              {ALIGNMENTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className={`fmt__btn fmt__align fmt__align--${a.id}`}
                  aria-label={a.label}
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

          <div className="rail__row">
            <span className="rail__row-label">Colour</span>
            <InkSwatches
              label="Line colour"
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
        heading: 'New section',
        author: 'candidate',
        entries: [
          { title: 'Title', bullets: ['What this was, and what came of it.'] },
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
      <div className="rail__row">
        <span className="rail__row-label">Add</span>
        <div className="rail__add" role="group" aria-label="Add to the resume">
          <button type="button" className="rail__add-btn" onClick={addSection}>
            Section
          </button>
        </div>
      </div>

      {added.length > 0 && (
        <ul className="rail__added">
          {added.map((edit) => {
            const ref = (edit as { ref: string }).ref;
            const label = edit.heading;
            return (
              <li key={ref} className="rail__added-item">
                <span className="rail__added-label">{label}</span>
                <button
                  type="button"
                  className="rail__added-remove"
                  aria-label={`Remove ${label}`}
                  onClick={() => remove(ref)}
                >
                  Remove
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
        <p className="rail__hint" data-tone="warn" role="status">
          Your experience is no longer in reverse-chronological order.
          Recruiters and applicant tracking systems expect the most recent role
          first; this resume will be read against that expectation.
        </p>
      )}

      <p className="rail__hint">
        Roles, qualifications and skills are added, reordered and removed on the
        document itself — hover any entry. Anything you add is recorded as
        written by you, not by the resume writer. A role the writer produced can
        be hidden but never deleted, because the match score is measured against
        it.
      </p>
    </>
  );
}
