import type { ReactNode } from 'react';
import type {
  DocumentStyle,
  FieldFormat,
  ResumeEdits,
  ResumeFormats,
  ResumeObject,
  TemplateId,
} from '@cvgs/core';
import { FormatToolbar } from './FormatToolbar.js';
import { TemplateEditor } from './TemplateEditor.js';
import { TemplateRail } from './TemplateRail.js';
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

  style: DocumentStyle;
  onStyleChange: (style: DocumentStyle) => void;
  formats: ResumeFormats;
  selectedFormat: FieldFormat | null;
  onFieldChange: (patch: Partial<Omit<FieldFormat, 'path'>>) => void;
  onSelectionChange: (path: string | null) => void;

  /** Save, export and anything else the calling screen owns. */
  actions: ReactNode;
  /** The sentence under the toolbar. Each screen explains its own document. */
  hint: ReactNode;
  /** Optional panel beside the canvas — provenance, for the career record. */
  aside?: ReactNode;
}

/**
 * The editing surface: template rail, formatting bar, canvas.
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
 */
export function DocumentWorkbench({
  documentKey,
  templateId,
  onChooseTemplate,
  templateClient,
  base,
  presented,
  onEditsChange,
  style,
  onStyleChange,
  formats,
  selectedFormat,
  onFieldChange,
  onSelectionChange,
  actions,
  hint,
  aside,
}: DocumentWorkbenchProps) {
  return (
    <div className="designer">
      <TemplateRail
        selected={templateId}
        onSelect={onChooseTemplate}
        client={templateClient}
      />

      <div className="designer__main">
        <FormatToolbar
          style={style}
          onStyleChange={onStyleChange}
          selected={selectedFormat}
          onFieldChange={onFieldChange}
          actions={actions}
        />

        <p className="designer__hint">{hint}</p>

        <div className="designer__canvas">
          {/*
           * Remounting on template change is what re-projects the same document
           * through a different renderer — the overlay is template-independent,
           * so nothing is lost across the switch.
           */}
          <TemplateEditor
            key={`${documentKey}:${templateId}`}
            templateId={templateId}
            base={base}
            presented={presented}
            onEditsChange={onEditsChange}
            style={style}
            formats={formats}
            onSelectionChange={onSelectionChange}
          />
        </div>
      </div>

      {aside}
    </div>
  );
}
