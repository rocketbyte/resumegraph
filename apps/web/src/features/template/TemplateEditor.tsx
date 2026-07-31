import { memo, useEffect, useState } from 'react';
import { Editor, Element, Frame, useEditor } from '@craftjs/core';
import type { ResumeEdits, ResumeObject, TemplateId } from '@cvgs/core';
import { TEMPLATE_RENDERERS } from './registry.js';
import { editsFromSerialized } from './serialize.js';

export interface TemplateEditorProps {
  templateId: TemplateId;
  /** The writer's resume — the base every overlay is expressed against. */
  base: ResumeObject;
  /**
   * The resume the document starts from: `base` with the overlay applied.
   *
   * Read ONCE, on mount. Craft.js owns the document after that, and a second
   * source of truth for the same text is how an editor loses a keystroke.
   * Remount (via the caller's `key`) is what re-projects a new resume.
   */
  presented: ResumeObject;
  /** Fires whenever the document's overlay changes, including back to empty. */
  onEditsChange: (edits: ResumeEdits) => void;
}

/**
 * Clears the selection before the page is painted for print.
 *
 * This is what lets an editable field be a `<textarea>` only while it is
 * selected: with nothing selected, the document is plain semantic text, which is
 * what belongs on paper. Without it, printing mid-edit would put input chrome on
 * the page.
 */
function ClearSelectionOnPrint() {
  const { actions } = useEditor();
  useEffect(() => {
    const clear = () => actions.clearEvents();
    window.addEventListener('beforeprint', clear);
    return () => window.removeEventListener('beforeprint', clear);
  }, [actions]);
  return null;
}

/**
 * Reports the document's overlay on every change.
 *
 * Deliberately computed from content rather than tracked as an event flag:
 * "differs from what the writer wrote" is a question about the document, so
 * deserializing the initial tree does not mark it dirty, and restoring a field
 * to its original wording makes it clean again. The documents are a few dozen
 * fields, so the diff is free at typing speed.
 */
function EditsReporter({
  base,
  onEditsChange,
}: Pick<TemplateEditorProps, 'base' | 'onEditsChange'>) {
  // `nodes` is the editor's node map; its identity changes on every prop write,
  // which is precisely the signal wanted here.
  const { query, nodes } = useEditor((state) => ({ nodes: state.nodes }));

  useEffect(() => {
    onEditsChange(editsFromSerialized(query.serialize(), base));
  }, [nodes, query, base, onEditsChange]);

  return null;
}

/**
 * The locked template editor.
 *
 * `indicator` is off and no toolbox exists, because there is nothing to drop.
 * Every node the resolver can build declares `LOCKED_RULES`, accepts no
 * presentational prop, and is never connected to a drag handle — see
 * `nodes/locked.ts`.
 *
 * Remount on template or resume change is the caller's job, via `key`.
 *
 * Memoized, and not as a micro-optimization: Craft.js keeps selection in its own
 * store, and re-rendering this subtree for an unrelated reason drops it. Without
 * this, a plan lookup resolving while the candidate had a bullet selected made
 * the editing controls vanish under their cursor.
 */
function TemplateEditorImpl({
  templateId,
  base,
  presented,
  onEditsChange,
}: TemplateEditorProps) {
  const { Document, resolver } = TEMPLATE_RENDERERS[templateId];

  /*
   * Frozen on mount. `presented` is derived from the live overlay, so it gets a
   * new identity on every keystroke — passing that straight through would defeat
   * the memo below and re-render the editor while the candidate is typing in it.
   * The component remounts on `key`, which is exactly when a new projection is
   * wanted.
   */
  const [initial] = useState(presented);

  return (
    <div className="tpl-editor">
      <Editor resolver={resolver}>
        <Frame>
          <Element is={Document} resume={initial} />
        </Frame>
        <EditsReporter base={base} onEditsChange={onEditsChange} />
        <ClearSelectionOnPrint />
      </Editor>
    </div>
  );
}

export const TemplateEditor = memo(TemplateEditorImpl);
