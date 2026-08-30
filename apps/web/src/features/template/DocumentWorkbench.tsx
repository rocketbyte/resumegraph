import type { ReactNode } from 'react';
import { chronologyWarnings } from '@cvgs/core';
import type {
  DocumentStyle,
  FieldFormat,
  ResumeEdits,
  ResumeFormats,
  ResumeObject,
  TemplateId,
} from '@cvgs/core';
import { ControlRail } from './ControlRail.js';
import { TemplateEditor } from './TemplateEditor.js';
import type { TemplateClient } from '../../api.js';

export interface DocumentWorkbenchProps {
  /** Remount key. Changing the template re-projects the same document. */
  documentKey: string;
  templateId: TemplateId;
  onChooseTemplate: (id: TemplateId) => void;
  templateClient?: TemplateClient;

  /** The document as stored, and as it currently reads. */
  base: ResumeObject;
  presented: ResumeObject;
  onEditsChange: (edits: ResumeEdits) => void;
  /** The document's structural operations, and how the rail adds to them. */
  structural?: ResumeEdits;
  onStructuralChange?: (structural: ResumeEdits) => void;

  style: DocumentStyle;
  onStyleChange: (style: DocumentStyle) => void;
  formats: ResumeFormats;
  selectedFormat: FieldFormat | null;
  onFieldChange: (patch: Partial<Omit<FieldFormat, 'path'>>) => void;
  onSelectionChange: (path: string | null) => void;

  /**
   * The screen's framing of its own document — what it IS, which differs
   * between a tailored résumé and the career record.
   *
   * It sits in the RAIL, with the controls it accompanies, rather than as a
   * line above the document: #47 removed that line, and the instruction for
   * formatting a line is now the rail's own words in the section where the
   * controls appear.
   */
  hint?: ReactNode;

  /** The document's own actions — save and export — for the panel's head. */
  actions?: ReactNode;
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
  hint,
  actions,
}: DocumentWorkbenchProps) {
  /*
   * Derived from what is ON THE PAGE, not from the writer's output: the point
   * of the check is the order the candidate put their roles in.
   */
  const outOfOrder = chronologyWarnings(presented);

  return (
    <div className="designer">
      {/*
       * The document comes first, so the controls are past the whole résumé in
       * the tab order. This is the way back to them without traversing it —
       * visible on focus, and the reason the panel carries a focus target.
       */}
      <a className="designer__skip" href="#document-controls">
        Skip to document controls
      </a>

      <div className="designer__main">
        <div className="designer__canvas">
          {/*
           * Remounting on template change is what re-projects the same document
           * through a different renderer — the overlay is template-independent,
           * so nothing is lost across the switch.
           */}
          <TemplateEditor
            /*
             * The structure is part of the key. The editor freezes its
             * projection at mount, so an entry the candidate adds reaches the
             * page only through a remount — without this, `add` wrote a correct
             * overlay that the document did not show until the page reloaded.
             * A structural change happens a handful of times per document; a
             * keystroke never does.
             */
            key={`${documentKey}:${templateId}:${JSON.stringify(structural ?? [])}`}
            templateId={templateId}
            base={base}
            presented={presented}
            onEditsChange={onEditsChange}
            structural={structural}
            onStructuralChange={onStructuralChange}
            style={style}
            formats={formats}
            onSelectionChange={onSelectionChange}
          />
        </div>
      </div>

      <ControlRail
        outOfOrder={outOfOrder}
        templateId={templateId}
        onChooseTemplate={onChooseTemplate}
        templateClient={templateClient}
        style={style}
        onStyleChange={onStyleChange}
        selectedFormat={selectedFormat}
        onFieldChange={onFieldChange}
        structural={structural}
        onStructuralChange={onStructuralChange}
        note={hint}
        actions={actions}
      />
    </div>
  );
}
