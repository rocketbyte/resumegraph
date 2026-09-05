import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Editor, Element, Frame, useEditor } from '@craftjs/core';
import type { NodeData, Nodes } from '@craftjs/core';
import { documentShapeKey } from '@cvgs/core';
import type {
  DocumentStyle,
  ResumeEdits,
  ResumeFormats,
  ResumeObject,
  ResumeSectionSpacing,
  SectionSpaceId,
  TemplateId,
} from '@cvgs/core';
import {
  TEMPLATE_RENDERERS,
  PagedSheet,
  useRepaginate,
  DocumentPresentationProvider,
  DocumentAuthoringProvider,
  DocumentSpacingProvider,
  DocumentOverlayProvider,
  preloadEditingLayer,
  type SpaceTarget,
} from '@cvgs/resume-templates';
import '@cvgs/resume-templates/document.css';
import { editsFromNodes } from './serialize.js';
import { readAppliedCollapsed } from '../../shell/sidebarState.js';

/**
 * How long the page waits before it is first fitted to the room it has.
 *
 * The pause is not for the measurement — it is for the EYE. This screen claims
 * the sidebar's width as it opens, so the shell spends the first moments
 * retracting a 268px column to a rail. Fitting into that measures a column
 * still changing size, and lands the page at its new scale in the same breath
 * as everything else moving, which makes the one deliberate movement on the
 * screen invisible among the rest.
 *
 * Waiting makes the sequence legible: the résumé paints at its own size, the
 * menu finishes retracting, and then the page grows into the room — measured
 * against a layout that has stopped, and animated by `paged.css`'s zoom
 * transition, which has a previous value to ease from only because of this.
 */
const FIT_AFTER_COLLAPSE_MS = 400;

/**
 * The same wait, for a screen with no collapse to sit through.
 *
 * Not zero. Zero fits during the first layout pass, so the page is simply BORN
 * at its new scale — correct, instant, and invisible: the candidate never sees
 * that the document was sized to their window. A hundred milliseconds is enough
 * for a frame at the page's own size to reach the screen, which is all the CSS
 * transition needs to have something to ease from.
 *
 * So the difference between the two values is not "wait" versus "do not wait".
 * It is how much there is to wait FOR: a menu retracting, or just a first paint.
 */
const FIT_WHEN_SETTLED_MS = 100;

export interface TemplateEditorProps {
  templateId: TemplateId;
  /** The writer's resume — the base every overlay is expressed against. */
  base: ResumeObject;
  /**
   * The resume the document starts from: `base` with the overlay applied.
   *
   * Read ONCE, when the document tree is built. Craft.js owns the document
   * after that, and a second source of truth for the same text is how an editor
   * loses a keystroke. A template or structure change rebuilds that tree — see
   * `DocumentTree` — which is what re-projects a new resume.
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
  /** Space above each named section, as stored. */
  sectionSpacing?: ResumeSectionSpacing;
  /**
   * How a gap in the document records its own size.
   *
   * Its presence is what puts a handle in every gap, on the same terms as
   * `onStructuralChange`: a surface that only displays a résumé passes nothing
   * and gets a document whose gaps render the recorded space and offer no
   * control.
   */
  onSpaceChange?: (target: SpaceTarget, space: SectionSpaceId) => void;
}

/**
 * The document's CONTENT: every node's data, and nothing about how it is being
 * pointed at.
 *
 * Craft keeps a node's `selected` and `hovered` flags in the same map as its
 * props, so `state.nodes` gets a new identity when the pointer merely CROSSES a
 * field. Both subscribers below read that map as their change signal, and so
 * both read a mouse movement as an edit: dragging the pointer across a résumé
 * re-diffed every node into an overlay and re-measured every page, dozens of
 * times a second, for a document that had not changed a character. Clicking a
 * field did it too — which is what a candidate reported as the editor
 * stuttering when they clicked into a line.
 *
 * `data` is the answer to "what does this node say", which is the question both
 * of them are actually asking. It also happens to be everything they need:
 * `editsFromNodes` reads `props` off it, so the signal and the input are one
 * value.
 *
 * The comparison stays cheap because Craft's store is immutable. An untouched
 * node keeps the same `data` object, so Craft's collector — which compares the
 * collected value deeply — settles on identity for all but the one node that
 * actually changed.
 */
function contentOf(nodes: Nodes): Record<string, NodeData> {
  const content: Record<string, NodeData> = {};
  for (const id of Object.keys(nodes)) {
    const node = nodes[id];
    if (node) content[id] = node.data;
  }
  return content;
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
  /*
   * The node DATA, which is both the signal and the input: it gets a new
   * identity when a field's text changes and keeps the old one when the pointer
   * merely passes over it, and `editsFromNodes` reads the props straight off it.
   * Nothing is serialized — `query.serialize()` would stringify the whole tree
   * per character typed only for this to parse it back.
   */
  const { content } = useEditor((state) => ({
    content: contentOf(state.nodes),
  }));

  useEffect(() => {
    onEditsChange(editsFromNodes(content, base, structural));
  }, [content, base, onEditsChange, structural]);

  return null;
}

/**
 * Repaginates when the document's CONTENT changes.
 *
 * Craft holds the text in its own store, so typing re-renders a node and nothing
 * above it — React sees no new children, and the ResizeObserver was measured not
 * to fire for content growth inside the observed subtree. Subscribing to what
 * the nodes SAY is the one signal that tracks what is actually on the page.
 * The measurement itself is coalesced to one per frame.
 *
 * Content, and not the node map — see `contentOf`. Measuring is a forced
 * synchronous layout of a two-page document, up to four passes of it, and
 * hanging that on the node map ran it every time the pointer crossed a field.
 * Selection needs none of it: a field occupies the same box edited or not, and
 * the sheet's ResizeObserver is there for the case where something moves
 * anyway.
 */
function RepaginateOnContentChange() {
  const repaginate = useRepaginate();
  const { content } = useEditor((state) => ({
    content: contentOf(state.nodes),
  }));
  useLayoutEffect(repaginate, [content, repaginate]);
  return null;
}

/**
 * The Craft.js document, and the reporters that watch it.
 *
 * Split out so that it — and ONLY it — carries the remount key. A structural
 * change has to rebuild the node tree: `<Frame>` children are Craft's initial
 * tree, read once, so an added entry reaches the page no other way. What it
 * does NOT have to rebuild is everything the tree hangs in. When the key sat on
 * the whole editor, removing one role tore down the paged sheet with it: the
 * scroll container was destroyed and recreated at zero height, so the canvas
 * jumped back to the top of page one; the candidate's chosen zoom was reset to
 * fit; the page count fell back to 1 and flashed; and the selected entry lost
 * its overlay. None of that is a consequence of the document's structure
 * changing — it is a consequence of where the key was.
 *
 * The projection arrives as a GETTER, not a value, and that is the honest
 * shape of it: it is read once, on mount, because Craft owns the document
 * afterwards and a second source of truth for the same text is how an editor
 * loses a keystroke. Taking it as a value made a prop out of something this
 * component never reads again — one that changes on every character typed into
 * a newly added role, since an addition carries its own words — and so
 * re-rendered the entire node tree to hand it a value it had already ignored.
 * The key is what re-reads it.
 */
function DocumentTree({
  Document,
  resolver,
  presented,
  base,
  onEditsChange,
  structural,
  onSelectionChange,
}: Pick<
  TemplateEditorProps,
  'base' | 'onEditsChange' | 'structural' | 'onSelectionChange'
> & {
  presented: () => ResumeObject;
  Document: (typeof TEMPLATE_RENDERERS)[TemplateId]['Document'];
  resolver: (typeof TEMPLATE_RENDERERS)[TemplateId]['resolver'];
}) {
  const [initial] = useState(presented);

  return (
    <Editor resolver={resolver}>
      <Frame>
        <Element is={Document} resume={initial} />
      </Frame>
      <RepaginateOnContentChange />
      <EditsReporter
        base={base}
        onEditsChange={onEditsChange}
        structural={structural}
      />
      <SelectionReporter onSelectionChange={onSelectionChange} />
      <ClearSelectionOnPrint />
    </Editor>
  );
}

/**
 * The locked template editor.
 *
 * `indicator` is off and no toolbox exists, because there is nothing to drop.
 * Every node the resolver can build declares `LOCKED_RULES`, accepts no
 * presentational prop, and is never connected to a drag handle — see
 * `nodes/locked.ts`.
 *
 * Remount on resume change is the caller's job, via `key`. A change of TEMPLATE
 * or of STRUCTURE is handled here instead, against `DocumentTree` alone, so the
 * sheet the document sits on survives both.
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
  sectionSpacing,
  onSpaceChange,
}: TemplateEditorProps) {
  const { Document, resolver } = TEMPLATE_RENDERERS[templateId];

  /*
   * No collapse to wait out, no wait.
   *
   * The long delay buys one thing: a menu retraction that does not have a zoom
   * running over it. A candidate who had already collapsed the sidebar before
   * opening this screen gets no retraction — the shell's claim finds it
   * collapsed and nothing moves — so waiting the full beat would be four
   * hundred milliseconds of nothing before a page grew for no visible reason.
   * They get the short one instead, which is still a wait, just not for a
   * movement that is not happening.
   *
   * Read from the document rather than from `useSidebarCollapse`, and captured
   * once. Subscribing to that context would re-render this component every time
   * the sidebar moved, which is the memoisation `TemplateEditor` exists to
   * keep — see the note on the export below. `useState`'s initialiser runs
   * during this first render, before the route's claim effect has fired, so
   * what it reads is the state the sidebar was in when the candidate pressed
   * Edit.
   */
  const [fitDelay] = useState(() =>
    readAppliedCollapsed() ? FIT_WHEN_SETTLED_MS : FIT_AFTER_COLLAPSE_MS,
  );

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

  /*
   * The two live inputs, held where reading them is not a reason to render.
   *
   * Both change identity on every character typed into a newly ADDED entry,
   * because an addition carries its own words inside its own `append` edit —
   * and neither is read on that occasion. The projection is read once, at
   * mount; the overlay is read when a collection writes the next one. Passing
   * them down as values re-rendered the whole résumé four times a word to
   * deliver something nothing looked at.
   */
  const live = useRef<ResumeEdits>(structural ?? []);
  live.current = structural ?? [];

  const projection = useRef(presented);
  projection.current = presented;
  const readPresented = useCallback(() => projection.current, []);

  const shape = documentShapeKey(structural ?? []);

  /*
   * The overlay as it stood when the shape last changed — what the document
   * DERIVES from. Refreshed exactly when something it could answer differently
   * has changed; see the authoring context for the whole argument.
   */
  const snapshot = useMemo(
    () => live.current,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shape],
  );

  /*
   * The overlay as it stands. The provider is what turns it into something the
   * document can read without re-rendering for a sentence — see
   * `authoring-context.tsx`.
   */
  const authoring = useMemo(
    () =>
      onStructuralChange
        ? { base, edits: structural ?? [], onEditsChange: onStructuralChange }
        : null,
    [base, structural, onStructuralChange],
  );

  /*
   * The sheet is OUTSIDE the editor, and outside the remount below.
   *
   * Nothing in it belongs to a particular node tree: it is a piece of paper, a
   * scroll position, a zoom the candidate chose and a page count. Craft's store
   * lives inside it instead of around it, so rebuilding the document swaps the
   * flow's children and leaves the paper — and everything the candidate can see
   * about where they are on it — exactly where it was. `useRepaginate` still
   * reaches the reporter, because context runs downwards.
   */
  const spacing = useMemo(
    () => ({ sections: sectionSpacing, onChange: onSpaceChange }),
    [sectionSpacing, onSpaceChange],
  );

  const document = useMemo(
    () => (
      <DocumentPresentationProvider style={style} formats={formats}>
        <DocumentOverlayProvider base={base} edits={snapshot}>
          <DocumentSpacingProvider value={spacing}>
            {/*
             * Presentation goes through context, NOT through node props: `<Frame>`
             * children are Craft's initial tree, so a `style` passed here would be
             * frozen at mount and the toolbar would appear to do nothing.
             */}
            <PagedSheet
              /*
               * The spacing is in the key because it changes every distance on the
               * page. The sheet's own observer would catch it — padding changes the
               * flow's height — but a measurement that is certain to happen beats
               * one that depends on an observer this file has already been bitten
               * by.
               */
              measureKey={`${templateId}:${JSON.stringify([style, sectionSpacing])}`}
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
              /* See `fitDelay` — a beat, but only when there is a collapse to
               * wait out. */
              fitDelayMs={fitDelay}
            >
              <DocumentTree
                /*
                 * The one thing that must be rebuilt, and the only thing that is.
                 * The editor freezes its projection at mount, so an entry the
                 * candidate adds — or the gap a removed one leaves — reaches the
                 * page only through a new tree.
                 *
                 * Keyed on the document's SHAPE and not on the overlay: an
                 * addition's words are stored inside its own `append` edit, so
                 * serializing the overlay whole made every character typed into a
                 * new role read as a structural change. The tree was rebuilt
                 * mid-word and the field went out from under the candidate's caret —
                 * which is what a lost focus while typing in a new entry actually
                 * was. A shape changes a handful of times per document; a keystroke
                 * never changes it.
                 */
                key={`${templateId}:${shape}`}
                Document={Document}
                resolver={resolver}
                presented={readPresented}
                base={base}
                onEditsChange={onEditsChange}
                structural={snapshot}
                onSelectionChange={onSelectionChange}
              />
            </PagedSheet>
          </DocumentSpacingProvider>
        </DocumentOverlayProvider>
      </DocumentPresentationProvider>
    ),
    /*
     * Every dependency here is stable across a keystroke, which is the point:
     * the document is the same React element from one character to the next, so
     * the sheet does not re-render, the editor does not re-render, and Craft is
     * left to update the one node that changed. It is rebuilt for the things
     * that genuinely change the page — a template, a style, a formatting rule,
     * a change of shape — and for nothing else.
     */
    [
      style,
      formats,
      spacing,
      sectionSpacing,
      templateId,
      shape,
      snapshot,
      Document,
      resolver,
      readPresented,
      base,
      onEditsChange,
      onSelectionChange,
      /* Captured once and never set again, so it costs this memo nothing — it
         is here because it is read inside, not because it can change. */
      fitDelay,
    ],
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
