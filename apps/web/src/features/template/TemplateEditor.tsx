import { memo, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Editor, Element, Frame, useEditor } from '@craftjs/core';
import type {
  DocumentStyle,
  ResumeEdits,
  ResumeFormats,
  ResumeObject,
  TemplateId,
} from '@cvgs/core';
import {
  TEMPLATE_RENDERERS,
  PagedSheet,
  useRepaginate,
  DocumentPresentationProvider,
  DocumentAuthoringProvider,
  preloadEditingLayer,
} from '@cvgs/resume-templates';
import '@cvgs/resume-templates/document.css';
import { editsFromNodes } from './serialize.js';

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
  /** Applied to the template root; absent means the template's own typography. */
  style?: DocumentStyle;
  /** Per-field formatting, addressed by the paths the edits use. */
  formats?: ResumeFormats;
  /** The path of the selected field, or null — drives the toolbar's field group. */
  onSelectionChange: (path: string | null) => void;
  /**
   * The document's STRUCTURAL operations — appended entries, declared sections,
   * removals.
   *
   * They live outside Craft.js because they are not node props: an append is a
   * decision, not a difference between two texts, and diffing the node tree
   * cannot recover it. Passed in so the overlay this editor reports carries
   * them through unchanged instead of dropping them on the next keystroke.
   */
  structural?: ResumeEdits;
  /**
   * How the document changes its own structure.
   *
   * Its presence is what makes the document AUTHORABLE: with no handler there
   * is no authoring context, so every collection reports that nothing can be
   * added and renders no control. A surface that only displays a résumé
   * therefore gets a read-only document without asking for one.
   */
  onStructuralChange?: (next: ResumeEdits) => void;
}

/**
 * Reports which field is selected, by its DOMAIN PATH rather than its Craft node
 * id — so the toolbar, the overlay and the stored formats all speak the same
 * language and nothing outside this file needs to know node ids exist.
 */
function SelectionReporter({
  onSelectionChange,
}: Pick<TemplateEditorProps, 'onSelectionChange'>) {
  const { path } = useEditor((state) => {
    const [id] = Array.from(state.events.selected);
    const props = id ? state.nodes[id]?.data.props : undefined;
    return {
      path:
        typeof props?.['path'] === 'string' ? (props['path'] as string) : null,
    };
  });

  useEffect(() => {
    onSelectionChange(path);
  }, [path, onSelectionChange]);

  return null;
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
  structural,
}: Pick<TemplateEditorProps, 'base' | 'onEditsChange' | 'structural'>) {
  // `nodes` is the editor's node map; its identity changes on every prop write,
  // which is precisely the signal wanted here — and it already holds the props,
  // so nothing has to be serialized to read them.
  const { nodes } = useEditor((state) => ({ nodes: state.nodes }));

  useEffect(() => {
    onEditsChange(editsFromNodes(nodes, base, structural));
  }, [nodes, base, onEditsChange, structural]);

  return null;
}

/**
 * Repaginates when the document's CONTENT changes.
 *
 * Craft holds the text in its own store, so typing re-renders a node and nothing
 * above it — React sees no new children, and the ResizeObserver was measured not
 * to fire for content growth inside the observed subtree. Subscribing to the
 * node map is the one signal that tracks what is actually on the page. The
 * measurement itself is coalesced to one per frame.
 */
function RepaginateOnContentChange() {
  const repaginate = useRepaginate();
  const { nodes } = useEditor((state) => ({ nodes: state.nodes }));
  useLayoutEffect(repaginate, [nodes, repaginate]);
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
  style,
  formats,
  onSelectionChange,
  structural,
  onStructuralChange,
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

  /*
   * Only the STRUCTURAL operations reach the authoring layer, and that is not a
   * narrowing for tidiness: `collectionOrder` reads appends, drops, hides and
   * orderings and nothing else, while the replacements change on every
   * keystroke. Passing the whole overlay would rebuild every collection as the
   * candidate typed.
   */
  /*
   * This surface exists to be edited, so it says so and the controls' chunk is
   * fetched while the candidate is reading rather than when they reach for a
   * button. Fire-and-forget: nothing here depends on it having arrived, and a
   * failed fetch simply means the first control waits, as it did before.
   */
  useEffect(() => {
    if (onStructuralChange) void preloadEditingLayer();
  }, [onStructuralChange]);

  const authoring = useMemo(
    () =>
      onStructuralChange
        ? { base, edits: structural ?? [], onEditsChange: onStructuralChange }
        : null,
    [base, structural, onStructuralChange],
  );

  const document = (
    <Editor resolver={resolver}>
      {/*
       * Presentation goes through context, NOT through node props: `<Frame>`
       * children are Craft's initial tree, so a `style` passed here would be
       * frozen at mount and the toolbar would appear to do nothing.
       */}
      <DocumentPresentationProvider style={style} formats={formats}>
        <PagedSheet
          measureKey={`${templateId}:${JSON.stringify(style)}`}
          /*
           * The editor is where a candidate reads their own corrections back, so
           * the page is drawn as large as the canvas has room for — up to 15%,
           * and only ever as much as fits without a horizontal scrollbar — with
           * a control to take it further either way.
           *
           * Nowhere else asks for it. The saved-résumé view and the export
           * renderer take the default of 1, because a rendered page is the page.
           */
          maxZoom={1.15}
        >
          <Frame>
            <Element is={Document} resume={initial} />
          </Frame>
          <RepaginateOnContentChange />
        </PagedSheet>
      </DocumentPresentationProvider>
      <EditsReporter
        base={base}
        onEditsChange={onEditsChange}
        structural={structural}
      />
      <SelectionReporter onSelectionChange={onSelectionChange} />
      <ClearSelectionOnPrint />
    </Editor>
  );

  /*
   * Saving is NOT mounted here, and that is deliberate. Autosave is a fact
   * about the SCREEN — which document this is and where it is written — not
   * about the editor, so the screen provides it and this component never learns
   * it exists. Authoring stays because it is the opposite: what may be done to
   * a document is the editor's own question, answered from the handlers it was
   * given.
   */
  return (
    <div className="tpl-editor">
      {authoring ? (
        <DocumentAuthoringProvider value={authoring}>
          {document}
        </DocumentAuthoringProvider>
      ) : (
        document
      )}
    </div>
  );
}

export const TemplateEditor = memo(TemplateEditorImpl);
