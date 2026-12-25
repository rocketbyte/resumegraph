import type { ReactNode } from 'react';
import { chronologyWarnings } from '@resumegraph/core';
import type {
  DocumentStyle,
  FieldFormat,
  Locale,
  ResumeEdits,
  ResumeFormats,
  ResumeObject,
  ResumeSectionSpacing,
  SectionSpaceId,
  TemplateId,
  Watermark,
} from '@resumegraph/core';
import type { SpaceTarget } from '@resumekit/react';
import { AddSection } from './AddSection.js';
import { ControlRail } from './ControlRail.js';
import { TemplateEditor } from './TemplateEditor.js';
import type { TemplateClient } from '../../api.js';
import { m } from '../../i18n/index.js';

export interface DocumentWorkbenchProps {
  /** Remount key. Changing the template re-projects the same document. */
  documentKey: string;
  /**
   * The career profile entries may be taken from, when this document may take
   * them. Absent on the profile's own editor.
   */
  library?: ResumeObject | null;
  templateId: TemplateId;
  onChooseTemplate: (id: TemplateId) => void;
  templateClient?: TemplateClient;

  /** The document as stored, and as it currently reads. */
  base: ResumeObject;
  presented: ResumeObject;
  onEditsChange: (edits: ResumeEdits) => void;
  /** The document's structural operations, and how the document adds to them. */
  structural?: ResumeEdits;
  onStructuralChange?: (structural: ResumeEdits) => void;

  style: DocumentStyle;
  onStyleChange: (style: DocumentStyle) => void;
  formats: ResumeFormats;
  selectedFormat: FieldFormat | null;
  onFieldChange: (patch: Partial<Omit<FieldFormat, 'path'>>) => void;
  onSelectionChange: (path: string | null) => void;
  /** Space above each named section, and how a gap records its own size. */
  sectionSpacing?: ResumeSectionSpacing;
  onSpaceChange?: (target: SpaceTarget, space: SectionSpaceId) => void;
  /** The language the document prints in, and how to change it. */
  language?: Locale;
  onLanguageChange?: (language: Locale) => void;
  /** The resume's photo, and how the candidate changes it (`resume-photo`). */
  photo?: string;
  onPhotoChange?: (photo: string | null) => void;
  /** The candidate's own watermark, and how they change it (#169). */
  watermark?: Watermark;
  onWatermarkChange?: (watermark: Watermark | null) => void;
  /**
   * Every mark printed over the pages: the candidate's own, then the brand mark
   * this account's file will carry. Not drawn on screen. One stable array.
   */
  watermarks?: readonly Watermark[];

  /**
   * The screen's framing of its own document — what it IS, which differs
   * between a tailored resume and the career record.
   *
   * It sits in the RAIL, with the controls it accompanies, rather than as a
   * line above the document: #47 removed that line, and the instruction for
   * formatting a line is now the rail's own words in the section where the
   * controls appear.
   */
  hint?: ReactNode;

  /** The document's own actions — export, and whatever the screen adds. */
  actions?: ReactNode;
  /**
   * The template and style panel. Off where the look is not the candidate's
   * to choose: the career profile is a record, never sent anyone.
   */
  rail?: boolean;
}

/**
 * The editing surface: control rail and canvas.
 *
 * It takes the document it edits, the presentation to display it with, and the
 * means of changing both — and **fetches nothing**. Two screens supply their own:
 * `/resumes/:id/editor` hands it the writer's output plus a stored overlay and
 * saves an overlay, so the writer's output stays intact underneath and an edit
 * stays reversible; `/global-resume` hands it the career record and saves the
 * record itself, because nothing generated it and there is nothing underneath to
 * protect.
 *
 * That is the whole of the change: WHAT this depends on, not what it does. The
 * rail, the bar and the canvas behave exactly as they did when this markup lived
 * inside `EditResume` — which the unchanged editor tests are the evidence for.
 *
 * #47 moved the formatting controls from the bar into the rail and #48 moved
 * save and export into the shell's top bar. The shell no longer draws one, so
 * the actions come back here — into the HEAD of the panel, beside every other
 * control that acts on this document. The screens still own what the actions
 * are; the panel owns where they sit.
 *
 * The canvas is FIRST in this markup and the panel second, matching what is
 * seen and the order focus moves in. Placing the panel on the trailing side by
 * reordering the presentation instead would leave a keyboard user meeting the
 * controls before the document they act on.
 */
export function DocumentWorkbench({
  documentKey,
  templateId,
  onChooseTemplate,
  templateClient,
  base,
  presented,
  onEditsChange,
  structural,
  onStructuralChange,
  style,
  onStyleChange,
  formats,
  selectedFormat,
  onFieldChange,
  onSelectionChange,
  sectionSpacing,
  onSpaceChange,
  language,
  onLanguageChange,
  photo,
  onPhotoChange,
  watermark,
  onWatermarkChange,
  watermarks,
  hint,
  actions,
  library,
  rail = true,
}: DocumentWorkbenchProps) {
  /*
   * Derived from what is ON THE PAGE, not from the writer's output: the point
   * of the check is the order the candidate put their roles in.
   */
  const outOfOrder = chronologyWarnings(presented);

  return (
    <div
      data-slot="designer"
      className="relative h-full min-h-0 grid grid-cols-[minmax(0,_1fr)] gap-(--space-5) items-stretch max-[60rem]:grid-cols-[minmax(0,_1fr)] max-[60rem]:h-auto"
    >
      {/*
       * The document comes first, so the controls are past the whole resume in
       * the tab order. This is the way back to them without traversing it —
       * visible on focus, and the reason the panel carries a focus target.
       */}
      {rail && (
        <a
          className="absolute left-(--space-4) top-(--space-4) z-48 rounded-(--radius-full) bg-(--color-accent) text-[var(--color-on-accent,_#fff)] text-(length:--text-sm) font-medium [transform:translateY(-200%)] py-(--space-2) px-(--space-4) focus-visible:[transform:none] focus-visible:outline-2 focus-visible:outline-(--color-accent) focus-visible:outline-offset-[2px]"
          href="#document-controls"
        >
          {m.workbench_skip()}
        </a>
      )}

      <div className="flex flex-col gap-(--space-3) min-w-0 min-h-0">
        <div className="max-[60rem]:overflow-x-auto flex-1 min-h-0 overflow-auto overscroll-contain bg-transparent border-0 p-(--space-5) print:bg-transparent print:border-0 print:p-0 in-data-guest:pt-(--space-8) in-data-guest:pb-(--space-12)">
          {/*
           * Keyed on the DOCUMENT alone — which resume this is, and nothing
           * about how it currently reads.
           *
           * The template and the structure used to be in this key too, and each
           * of them tore down the paged sheet along with the tree it was really
           * asking to rebuild: removing a role reset the scroll to page one,
           * discarded the candidate's zoom, and flashed the page count. Both
           * now rebuild `DocumentTree` from inside the editor, which is the
           * part that has to be rebuilt and the only part that is.
           */}
          <TemplateEditor
            key={documentKey}
            templateId={templateId}
            base={base}
            presented={presented}
            onEditsChange={onEditsChange}
            structural={structural}
            onStructuralChange={onStructuralChange}
            style={style}
            formats={formats}
            onSelectionChange={onSelectionChange}
            sectionSpacing={sectionSpacing}
            onSpaceChange={onSpaceChange}
            language={language}
            photo={photo}
            onPhotoChange={onPhotoChange}
            watermarks={watermarks}
            library={library}
          />
          {onStructuralChange && (
            <AddSection
              structural={structural ?? []}
              onStructuralChange={onStructuralChange}
              outOfOrder={outOfOrder}
            />
          )}
        </div>
      </div>

      {rail && (
        <ControlRail
          templateId={templateId}
          onChooseTemplate={onChooseTemplate}
          templateClient={templateClient}
          style={style}
          onStyleChange={onStyleChange}
          language={language}
          onLanguageChange={onLanguageChange}
          watermark={watermark}
          onWatermarkChange={onWatermarkChange}
          selectedFormat={selectedFormat}
          onFieldChange={onFieldChange}
          note={hint}
          actions={actions}
        />
      )}
    </div>
  );
}
