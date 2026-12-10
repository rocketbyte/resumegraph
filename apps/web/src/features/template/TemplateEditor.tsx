import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useSyncExternalStore, type ReactNode } from 'react';
import { documentShapeKey, LocaleSchema } from '@resumegraph/core';
import type {
  DocumentStyle,
  ResumeEdits,
  ResumeFormats,
  ResumeObject,
  ResumeSectionSpacing,
  ResumePresentation,
  SectionSpaceId,
  TemplateId,
  Watermark,
} from '@resumegraph/core';
import {
  DateIssuesProvider,
  DocumentAuthoringProvider,
  DocumentOverlayProvider,
  DocumentPresentationProvider,
  DocumentSpacingProvider,
  FieldRegistryProvider,
  PagedSheet,
  preloadEditingLayer,
  TEMPLATE_RENDERERS,
  TemplateDocument,
  useFieldRegistry,
  useRepaginate,
  ZOOM_MIN,
  type SpaceTarget,
} from '@resumekit/react';
import '@resumekit/react/document.css';
import { cn } from '@/lib/utils';
import { ResumePhotoUpload } from './ResumePhotoUpload.js';
import { useTemplateSwitch } from './useTemplateSwitch.js';
import { editsFromFields } from './serialize.js';
import { readAppliedCollapsed } from '../../shell/sidebarState.js';

/**
 * How long the page waits before it is first fitted to the room it has.
 *
 * The pause is not for the measurement — it is for the EYE. This screen claims
 * the sidebar's width as it opens, so the shell spends the first moments
 * retracting a 240px column to a rail. Fitting into that measures a column
 * still changing size, and lands the page at its new scale in the same breath
 * as everything else moving, which makes the one deliberate movement on the
 * screen invisible among the rest.
 *
 * Waiting makes the sequence legible: the resume paints at its own size, the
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
  /**
   * Fires whenever the document's overlay changes, including back to empty.
   *
   * `shown` is every field path this template draws. The overlay is built from
   * those fields alone, so the owner must keep any replacement whose field is
   * not among them — see `withUnshownReplacements`.
   */
  onEditsChange: (edits: ResumeEdits, shown: ReadonlySet<string>) => void;
  /** Applied to the template root; absent means the template's own typography. */
  style?: DocumentStyle;
  /** Per-field formatting, addressed by the paths the edits use. */
  formats?: ResumeFormats;
  /** The path of the selected field, or null — drives the toolbar's field group. */
  onSelectionChange: (path: string | null) => void;
  /** The career profile entries may be taken from; see `DocumentWorkbench`. */
  library?: ResumeObject | null;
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
   * added and renders no control. A surface that only displays a resume
   * therefore gets a read-only document without asking for one.
   */
  onStructuralChange?: (next: ResumeEdits) => void;
  /** Space above each named section, as stored. */
  sectionSpacing?: ResumeSectionSpacing;
  /** The language the document prints in. Absent is English. */
  language?: string;
  /** The resume's photo, as stored (`resume-photo`). Absent draws the initials. */
  photo?: string;
  /**
   * How the candidate changes the photo. Absent, the portrait slot draws the
   * photo (or the initials) and offers no control.
   */
  onPhotoChange?: (photo: string | null) => void;
  /**
   * Marks laid over every page: the candidate's own watermark, then the brand
   * mark the server will put on this account's file (#169). Pass one stable
   * array — a new one per render re-renders the document.
   */
  watermarks?: readonly Watermark[];
  /**
   * How a gap in the document records its own size.
   *
   * Its presence is what puts a handle in every gap, on the same terms as
   * `onStructuralChange`: a surface that only displays a resume passes nothing
   * and gets a document whose gaps render the recorded space and offer no
   * control.
   */
  onSpaceChange?: (target: SpaceTarget, space: SectionSpaceId) => void;
}

/** The photo control, where the screen offers one (`resume-photo`). */
function MaybePhotoUpload({
  onChange,
  children,
}: {
  onChange: ((photo: string | null) => void) | undefined;
  children: ReactNode;
}) {
  if (!onChange) return children;
  return <ResumePhotoUpload onChange={onChange}>{children}</ResumePhotoUpload>;
}

/** For a store that is not there — the read-only document mounts none. */
const noSubscribe = () => () => undefined;

/**
 * Clears the selection before the page is painted for print.
 *
 * This is what lets an editable field be a `<textarea>` only while it is
 * selected: with nothing selected, the document is plain semantic text, which is
 * what belongs on paper. Without it, printing mid-edit would put input chrome on
 * the page.
 */
function ClearSelectionOnPrint() {
  const registry = useFieldRegistry();
  useEffect(() => {
    const selection = registry?.selection;
    if (!selection) return;
    const clear = () => selection.set(null);
    window.addEventListener('beforeprint', clear);
    return () => window.removeEventListener('beforeprint', clear);
  }, [registry]);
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
   * The registry's revision, which is the signal; the values are the input.
   *
   * They are separate now because the values live in a ref and are mutated in
   * place — the map's identity never changes, so it cannot be a dependency. The
   * counter moves only when a value does, which is the property the old node
   * map had and the reason this was never hung on selection: the pointer
   * crossing a field must not rebuild the overlay.
   */
  const registry = useFieldRegistry();
  const revision = useSyncExternalStore(
    registry?.revision.subscribe ?? noSubscribe,
    () => registry?.revision.get() ?? 0,
    () => 0,
  );

  useEffect(() => {
    if (!registry) return;
    void revision;
    const values = registry.values.current;
    onEditsChange(
      editsFromFields(values, base, structural, registry.defaults.current),
      new Set(values.keys()),
    );
  }, [registry, revision, base, onEditsChange, structural]);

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
  const registry = useFieldRegistry();
  const revision = useSyncExternalStore(
    registry?.revision.subscribe ?? noSubscribe,
    () => registry?.revision.get() ?? 0,
    () => 0,
  );
  useLayoutEffect(repaginate, [revision, repaginate]);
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
}) {
  const [initial] = useState(presented);

  return (
    /*
     * The selection is reported by its DOMAIN PATH, the language the toolbar,
     * the overlay and the stored formats share.
     */
    <FieldRegistryProvider enabled onSelectionChange={onSelectionChange}>
      {/*
       * Inside the registry, because it reads the live field values — and only
       * here, which is what keeps the marking out of the read-only preview and
       * out of the exported PDF.
       */}
      <DateIssuesProvider>
        <Document resume={initial} />
      </DateIssuesProvider>
      <RepaginateOnContentChange />
      <EditsReporter
        base={base}
        onEditsChange={onEditsChange}
        structural={structural}
      />
      <ClearSelectionOnPrint />
    </FieldRegistryProvider>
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
  language,
  photo,
  onPhotoChange,
  watermarks,
  library,
}: TemplateEditorProps) {
  /* A switch keeps the current page on screen while the chosen template is
     rendered off-screen, and draws it once its faces have loaded. */
  const { shown, preparing, warming, ready } = useTemplateSwitch(templateId);
  /*
   * What the candidate sees of a switch: a light sweeping the page from the
   * click (each pass finishes, so even an instant switch shows one), and the
   * new template settling in when it arrives. Neither hides the resume.
   */
  const [sweeping, setSweeping] = useState(false);
  const [arriving, setArriving] = useState(false);
  const lastShown = useRef(shown);
  useEffect(() => {
    if (preparing) setSweeping(true);
  }, [preparing]);
  /* Before paint, so the new template is never drawn at full strength for a
     frame and then dimmed. */
  useLayoutEffect(() => {
    if (shown === lastShown.current) return;
    lastShown.current = shown;
    setArriving(true);
  }, [shown]);
  /* A sweep with no pass to finish (reduced motion draws none) still ends. */
  useEffect(() => {
    if (preparing || !sweeping) return;
    const done = setTimeout(() => setSweeping(false), SWEEP_MS);
    return () => clearTimeout(done);
  }, [preparing, sweeping]);
  const { Document } = TEMPLATE_RENDERERS[shown];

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
   * them down as values re-rendered the whole resume four times a word to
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
        ? {
            base,
            edits: structural ?? [],
            onEditsChange: onStructuralChange,
            library,
          }
        : null,
    [base, structural, onStructuralChange, library],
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
      <DocumentPresentationProvider
        style={style}
        formats={formats}
        language={language}
        photo={photo}
      >
        <MaybePhotoUpload onChange={onPhotoChange}>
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
                measureKey={`${shown}:${JSON.stringify([style, sectionSpacing, language])}`}
                /*
                 * As large as the canvas has room for, up to 15%; on a canvas
                 * narrower than the paper (a phone, a tablet beside the rail) the
                 * page shrinks to fit rather than being cut off. The zoom control
                 * shows the percentage and takes it further either way.
                 */
                maxZoom={1.15}
                minZoom={ZOOM_MIN}
                watermarks={watermarks}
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
                  key={`${shown}:${shape}`}
                  Document={Document}
                  presented={readPresented}
                  base={base}
                  onEditsChange={onEditsChange}
                  structural={snapshot}
                  onSelectionChange={onSelectionChange}
                />
              </PagedSheet>
            </DocumentSpacingProvider>
          </DocumentOverlayProvider>
        </MaybePhotoUpload>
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
      language,
      photo,
      onPhotoChange,
      watermarks,
      shown,
      shape,
      snapshot,
      Document,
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
    <div
      className={cn(
        'tpl-editor relative',
        arriving && 'animate-template-in motion-reduce:animate-none',
      )}
      aria-busy={preparing || undefined}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) setArriving(false);
      }}
    >
      {authoring ? (
        <DocumentAuthoringProvider value={authoring}>
          {document}
        </DocumentAuthoringProvider>
      ) : (
        document
      )}
      {sweeping && (
        <SwitchSweep
          onPassEnd={() => {
            if (!preparing) setSweeping(false);
          }}
        />
      )}
      {warming && (
        <WarmTemplate
          key={warming}
          templateId={warming}
          resume={readPresented()}
          style={style}
          formats={formats}
          language={language}
          onReady={ready}
        />
      )}
    </div>
  );
}

export const TemplateEditor = memo(TemplateEditorImpl);

/** One pass of the sweep: `--animate-page-sweep` in theme.css. */
const SWEEP_MS = 900;

/**
 * A band of the accent sweeping across the page while the chosen template gets
 * ready, like a skeleton loading: the page stays readable and usable beneath
 * it. It starts on the click and always finishes the pass it is on, so a
 * switch that is ready at once still shows one. None under reduced motion.
 */
function SwitchSweep({ onPassEnd }: { onPassEnd: () => void }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden motion-reduce:hidden"
    >
      <div
        className="absolute inset-y-0 w-2/5 bg-linear-to-r from-transparent via-(--color-accent)/18 to-transparent animate-page-sweep"
        onAnimationIteration={onPassEnd}
        onAnimationEnd={onPassEnd}
      />
    </div>
  );
}

/**
 * The chosen template, rendered read-only and out of sight with the resume and
 * style the editor is about to draw. Laying it out makes the browser fetch the
 * faces it uses. Once its pages have settled, the exact faces its text is set
 * in (family, weight and style, read from the rendered page) are loaded for
 * that text, and only then is it reported ready, so the editor draws the
 * template already in its own type.
 */
function WarmTemplate({
  templateId,
  resume,
  style,
  formats,
  language,
  onReady,
}: {
  templateId: TemplateId;
  resume: ResumeObject;
  style: DocumentStyle | undefined;
  formats: ResumeFormats | undefined;
  language: TemplateEditorProps['language'];
  onReady: (id: TemplateId) => void;
}) {
  /* Read once: the warm-up is for this template as it was when chosen. */
  const [presentation] = useState<ResumePresentation>(() => ({
    template_id: templateId,
    edits: [],
    style,
    formats,
    /* The language the editor draws in; an unknown one is the template's. */
    language: LocaleSchema.safeParse(language).data,
    updated_at: '',
  }));
  const root = useRef<HTMLDivElement>(null);
  const settled = useCallback(() => {
    const page = root.current;
    if (!page) return;
    void loadFaces(page, templateId).then(() => onReady(templateId));
  }, [onReady, templateId]);

  return (
    <div
      ref={root}
      aria-hidden
      inert
      className="pointer-events-none fixed top-0 left-[-200vw] h-[11in] w-[8.5in] overflow-hidden opacity-0 [contain:strict]"
    >
      <TemplateDocument
        resume={resume}
        presentation={presentation}
        onReady={settled}
      />
    </div>
  );
}

/**
 * Loads the faces the editor will draw `templateId` in:
 *
 * - every face the text in `page` is set in, for the characters it draws (a
 *   face split by unicode range loads only the parts needed), plus each
 *   family's bold and italic, which Bold and Italic are a click away from;
 * - every family the template's own stylesheet declares, regular and bold.
 *   The editor draws what a read-only page leaves out (placeholders for empty
 *   fields, the headings of empty sections), so the page alone cannot say
 *   which faces those need.
 *
 * Never rejects: a face that fails to load is the fallback the browser would
 * draw anyway, and the switch's own cap bounds the wait.
 */
async function loadFaces(
  page: HTMLElement,
  templateId: TemplateId,
): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const faces = new Map<string, string>();
  const add = (font: string, text: string) =>
    faces.set(font, (faces.get(font) ?? '') + text);
  const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent?.trim();
    const parent = node.parentElement;
    if (!text || !parent) continue;
    const c = getComputedStyle(parent);
    add(`${c.fontStyle} ${c.fontWeight} 16px ${c.fontFamily}`, text);
    add(`normal 700 16px ${c.fontFamily}`, text);
    add(`italic ${c.fontWeight} 16px ${c.fontFamily}`, text);
  }
  const sample = [...faces.values()].join('') || 'Aa';
  for (const family of declaredFamilies(page, templateId)) {
    add(`normal 400 16px ${family}`, sample);
    add(`normal 700 16px ${family}`, sample);
  }
  await Promise.all(
    [...faces].map(([font, text]) =>
      document.fonts.load(font, text).catch(() => undefined),
    ),
  );
}

/**
 * The font families declared by rules scoped to the template's root class
 * (`.tpl-<id>`), read from the loaded stylesheets. Templates name their
 * families through custom properties, so each `var()` is resolved against the
 * template's root in `page`, where the template and the document style have
 * set them.
 */
function declaredFamilies(
  page: HTMLElement,
  templateId: TemplateId,
): Set<string> {
  const scope = `.tpl-${templateId}`;
  const root = page.querySelector<HTMLElement>(scope);
  if (!root) return new Set();
  const vars = getComputedStyle(root);
  const resolve = (value: string) =>
    value.replace(
      /var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)/g,
      (_, name: string, fallback?: string) =>
        vars.getPropertyValue(name).trim() || fallback?.trim() || '',
    );
  const families = new Set<string>();
  const visit = (rules: CSSRuleList) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule && rule.selectorText.includes(scope)) {
        const family = resolve(rule.style.fontFamily);
        if (family && !family.includes('var(')) families.add(family);
      }
      if ('cssRules' in rule) visit((rule as CSSGroupingRule).cssRules);
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      visit(sheet.cssRules);
    } catch {
      /* A stylesheet from another origin cannot be read; none of ours is. */
    }
  }
  return families;
}
