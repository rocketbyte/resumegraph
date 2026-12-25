import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import {
  DEFAULT_TEMPLATE_ID,
  SCALE_DEFAULT,
  TemplateIdSchema,
  formatFor,
  formatIsEmpty,
  isSetEdit,
  exportWatermarks,
  withoutUnfilledAdditions,
  type ResumeSectionSpacing,
  type SectionSpaceId,
  type DocumentStyle,
  type FieldFormat,
  type Locale,
  asResumeObject,
  type ResumeEdits,
  type ResumeFormats,
  type RunView,
  type TemplateId,
  type UsageView,
  type Watermark,
  withUnshownReplacements,
} from '@resumegraph/core';
import {
  createAccountClient,
  createResumeClient,
  type AccountClient,
  type ResumeClient,
} from '../../api.js';
import {
  presentedResume,
  type AutosaveContextValue,
  type SpaceTarget,
} from '@resumekit/react';
import { same, sameEdits } from './serialize.js';
import { useLocale } from '../../i18n/index.js';

export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

/**
 * How long a burst of typing is allowed to run before it is written down.
 *
 * One second, and it is measured from the last CHANGE to the document rather
 * than from the last keystroke — the nodes throttle their own prop writes, so a
 * timer started per character would be restarted by characters that had not
 * reached the document yet.
 */
const AUTOSAVE_SETTLE_MS = 1000;

/**
 * What a component has asked for, and how long that is worth waiting.
 *
 * `now` is a finished act — a bullet added, a role removed — and waiting on it
 * would only mean the candidate looking at an unsaved document. `soon` is a
 * keystroke in the middle of a word. The LAST request wins rather than the most
 * urgent one: typing into a role straight after adding it should be one write
 * when the sentence is done, not one for the add and another a second later.
 */
type SaveRequest = 'now' | 'soon' | null;

/**
 * What a document is set in before anybody chooses. Matches the template's own
 * defaults, so applying it changes nothing — the toolbar has something concrete
 * to show without opening the designer counting as an edit.
 */
export const DEFAULT_DOCUMENT_STYLE: DocumentStyle = {
  font: 'helvetica',
  ink: 'ink',
  scale: SCALE_DEFAULT,
};

export interface DesignerState {
  run: RunView | null;
  loadFailed: boolean;
  templateId: TemplateId;
  /** The overlay the document currently holds. */
  edits: ResumeEdits;
  status: SaveStatus;
  /**
   * Whether this resume's PDF carries the brand watermark (#169). Assumed so
   * until the plan is known, as the server would mark it if it could not read
   * the plan.
   */
  watermarked: boolean;
  /** How the document is set. Always concrete, so the toolbar always has state. */
  style: DocumentStyle;
  /** Per-field formatting, empty until the candidate applies some. */
  formats: ResumeFormats;
  /** Space above each named section, empty until a gap is opened. */
  sectionSpacing: ResumeSectionSpacing;
  /** The language the document prints in — its own, not the app's. */
  language: Locale;
  setLanguage: (language: Locale) => void;
  /** The resume's photo as a `data:` URL (`resume-photo`); absent draws the initials. */
  photo: string | undefined;
  /** A new photo, or `null` when the candidate removed it. Saves at once. */
  setPhoto: (photo: string | null) => void;
  /** The candidate's own watermark ("Draft"), absent when they set none. */
  watermark: Watermark | undefined;
  /** A new watermark, or `null` to remove it. Saves like a style change. */
  setWatermark: (watermark: Watermark | null) => void;
  /**
   * The marks the server will lay over this account's file — the brand mark
   * on a plan without `template_export` (#169) — so a print from the editor
   * carries what the PDF will. A hint: the server decides the file. Empty until
   * the plan is known.
   */
  brandMarks: readonly Watermark[];
  /**
   * Record space above a gap.
   *
   * One entry point for both stores, because they are one control: a SECTION's
   * space is keyed by name in `section_spacing`, an ENTRY's by path on the
   * per-field formats, and which of those a gap writes to is not a decision the
   * document should have to make.
   */
  setSpace: (target: SpaceTarget, space: SectionSpaceId) => void;
  /** The selected field's path, or null. */
  selection: string | null;
  /** The selected field's formatting, or null when nothing is selected. */
  selectedFormat: FieldFormat | null;
  /**
   * A value that changes exactly when the document's STRUCTURE does — an entry
   * added, hidden, moved, a section declared.
   *
   * What `structural` below is memoized against, and offered here for anything
   * that needs to notice a structural change without diffing the overlay.
   */
  structureKey: string;
  /**
   * The overlay's structural operations, at an identity that changes ONLY when
   * they do.
   *
   * Load-bearing rather than tidy. This is a prop on the memoized editor and
   * the authoring context every collection in the document reads, so a fresh
   * array per keystroke — which is what filtering the overlay inline produced —
   * re-rendered the whole resume to hand it a list identical to the one it had.
   */
  structural: ResumeEdits;
  /** Replace them, keeping the replacements. Stable, so it may be a dependency. */
  setStructural: (next: ResumeEdits) => void;
  /**
   * `shown`, when given, is the fields the editor draws. Replacements for any
   * other field are kept, so switching template never loses data.
   */
  setEdits: (edits: ResumeEdits, shown?: ReadonlySet<string>) => void;
  setStyle: (style: DocumentStyle) => void;
  setSelection: (path: string | null) => void;
  formatSelection: (patch: Partial<Omit<FieldFormat, 'path'>>) => void;
  chooseTemplate: (id: TemplateId) => void;
  /**
   * Store the document now. Still here because a FAILED autosave has to be
   * retryable by hand — the screen offers it as a retry and nowhere else.
   */
  save: () => Promise<void>;
  /**
   * What the document is given so it can store itself, for the screen to put
   * in context. Permanently stable, so putting it there costs nothing.
   */
  autosave: AutosaveContextValue;
}

/**
 * Everything the designer route holds around the editor.
 *
 * Craft.js owns the canvas; nothing here shadows it. This holds the three things
 * that are not canvas state: the fetched run, which template is being previewed
 * (mirrored into `?template=` so a chosen template survives a reload and can be
 * linked), and whether the document is saved.
 */
export function useDesignerState(
  runId: string | undefined,
  client?: ResumeClient,
  accountClient?: AccountClient,
): DesignerState {
  const api = useMemo(() => client ?? createResumeClient(), [client]);
  const account = useMemo(
    () => accountClient ?? createAccountClient(),
    [accountClient],
  );
  const [params, setParams] = useSearchParams();
  const location = useLocation();

  const [run, setRun] = useState<RunView | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [usage, setUsage] = useState<UsageView | null>(null);
  const [savedEdits, setSavedEdits] = useState<ResumeEdits>([]);
  const [edits, setEditsState] = useState<ResumeEdits>([]);
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [chosen, setChosen] = useState<TemplateId | null>(null);
  const [style, setStyleState] = useState<DocumentStyle>(
    DEFAULT_DOCUMENT_STYLE,
  );
  const [formats, setFormats] = useState<ResumeFormats>([]);
  const [selection, setSelection] = useState<string | null>(null);
  // What was last SAVED, so dirtiness stays a question about the document
  // rather than a flag somebody has to remember to set.
  const [savedStyle, setSavedStyle] = useState<DocumentStyle>(
    DEFAULT_DOCUMENT_STYLE,
  );
  const [savedFormats, setSavedFormats] = useState<ResumeFormats>([]);
  const [sectionSpacing, setSectionSpacing] = useState<ResumeSectionSpacing>(
    [],
  );
  const [savedSpacing, setSavedSpacing] = useState<ResumeSectionSpacing>([]);
  /*
   * A resume never saved starts in the app's language; a stored one without a
   * language has always printed English, and keeps doing so.
   */
  const appLocale = useLocale();
  const [language, setLanguageState] = useState<Locale>(appLocale);
  const [savedLanguage, setSavedLanguage] = useState<Locale>('en');
  const [photo, setPhotoState] = useState<string | undefined>();
  const [savedPhoto, setSavedPhoto] = useState<string | undefined>();
  const [watermark, setWatermarkState] = useState<Watermark | undefined>();
  const [savedWatermark, setSavedWatermark] = useState<Watermark | undefined>();
  /*
   * The stored TEMPLATE, which is part of what "saved" means and was not being
   * compared. It mattered little while a save was a button — choosing a
   * template and then correcting a line saved both — but with the button gone,
   * a template chosen and nothing else typed had no way to be written down at
   * all. It is a presentation choice exactly like the typeface beside it, and
   * it is now compared exactly like one.
   */
  const [savedTemplate, setSavedTemplate] =
    useState<TemplateId>(DEFAULT_TEMPLATE_ID);
  /**
   * What the document has asked for and not yet been given.
   *
   * A REF, and that is the whole performance story of this feature. Asking to
   * be saved is not a change to anything on screen, so it must not be a render:
   * held as state, a keystroke would re-render this hook, the route, the
   * workbench and the editor beneath it, sixty times a sentence, to move a
   * three-valued flag nobody displays. Held here it costs an assignment.
   *
   * What makes that safe is that nothing polls it. The effect below runs when
   * the DOCUMENT changes, which is the same moment a request could have been
   * made and the only moment one could be worth acting on — so the flag is
   * always read fresh, and never read early.
   */
  const request = useRef<SaveRequest>(null);

  /**
   * Whether the safety net below has already been used since the document was
   * last clean. See the effect for what it is a net for, and why it gets one
   * try rather than unlimited ones.
   */
  const unprompted = useRef(false);

  /**
   * How many writes have COMPLETED, success or failure.
   *
   * The scheduler needs to reconsider after every one of them, and `status` is
   * not a reliable signal that one happened: a fast server resolves inside the
   * same tick the write started in, React batches `saving` and the result that
   * follows it into one render, and the status the effect sees never moves. A
   * document left dirty by such a write was then never looked at again. This is
   * one extra render per write — against a save, which is rare, rather than
   * against a keystroke, which is not.
   */
  const [written, setWritten] = useState(0);

  useEffect(() => {
    if (!runId) return;
    let alive = true;
    api
      .getRun(runId)
      .then((view) => {
        if (!alive) return;
        setRun(view);
        /*
         * The stored overlay, minus additions nobody ever typed into.
         *
         * An overlay records what the candidate decided, and an entry with
         * nothing in it records none — it draws no item in the preview or the
         * export, and one press brings back an identical one. What it does do is
         * PERSIST, so a control that appeared not to work left one behind per
         * press: the links add wrote entries every reader silently skipped, and
         * a resume accumulated a hundred blank links that showed up the moment
         * that was fixed.
         *
         * Pruned HERE, at the one point a stored overlay is adopted, rather than
         * in the projection or the save. In the projection it would delete the
         * entry the candidate has this second pressed add for; in the save it
         * would race their typing. At load the question is unambiguous — this
         * survived a reload with nothing in it.
         *
         * `savedEdits` keeps what the SERVER has, so the difference reads as an
         * unsaved change and the next save persists the pruning. A save that
         * fails leaves the document exactly as it was, which is the rule the
         * rest of this hook already follows.
         */
        const stored = withoutUnfilledAdditions(view.presentation?.edits ?? []);
        setSavedEdits(view.presentation?.edits ?? []);
        setEditsState(stored);
        // Absent style means the template's own, which is what the default is.
        const storedStyle = view.presentation?.style ?? DEFAULT_DOCUMENT_STYLE;
        const storedFormats = view.presentation?.formats ?? [];
        const storedSpacing = view.presentation?.section_spacing ?? [];
        setStyleState(storedStyle);
        setSavedStyle(storedStyle);
        setFormats(storedFormats);
        setSavedFormats(storedFormats);
        setSectionSpacing(storedSpacing);
        setSavedSpacing(storedSpacing);
        setSavedTemplate(view.presentation?.template_id ?? DEFAULT_TEMPLATE_ID);
        if (view.presentation) {
          const storedLanguage = view.presentation.language ?? 'en';
          setLanguageState(storedLanguage);
          setSavedLanguage(storedLanguage);
        }
        setPhotoState(view.presentation?.photo);
        setSavedPhoto(view.presentation?.photo);
        setWatermarkState(view.presentation?.watermark);
        setSavedWatermark(view.presentation?.watermark);
      })
      .catch(() => alive && setLoadFailed(true));
    return () => {
      alive = false;
    };
  }, [runId, api]);

  // The entitlement gate is a product boundary, not a security one: a failed
  // read must not silently unlock the export, so it falls closed.
  useEffect(() => {
    let alive = true;
    account
      .getUsage()
      .then((u) => alive && setUsage(u))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [account]);

  const urlTemplate = TemplateIdSchema.safeParse(params.get('template'));
  const templateId =
    chosen ??
    (urlTemplate.success ? urlTemplate.data : undefined) ??
    run?.presentation?.template_id ??
    DEFAULT_TEMPLATE_ID;

  /**
   * What "dirty" is decided against, read at the moment it is decided rather
   * than closed over.
   *
   * A ref, for the same reason `request` is one, and with more reach.
   * `settle` is the root of nearly every callback this hook hands downwards —
   * `setEdits` is built from it and IS the editor's `onEditsChange` — so a
   * `settle` rebuilt on every keystroke gave the document a new prop per
   * character, defeated `TemplateEditor`'s `memo`, and re-rendered the entire
   * resume to report a letter Craft.js had already drawn. The values are the
   * same ones the closure held (both are the last render's); only the identity
   * differs, and only the identity was costing anything.
   */
  const compared = useRef({
    edits,
    style,
    formats,
    templateId,
    sectionSpacing,
    language,
    photo,
    watermark,
    savedEdits,
    savedStyle,
    savedFormats,
    savedTemplate,
    savedSpacing,
    savedLanguage,
    savedPhoto,
    savedWatermark,
  });
  compared.current = {
    edits,
    style,
    formats,
    templateId,
    sectionSpacing,
    language,
    photo,
    watermark,
    savedEdits,
    savedStyle,
    savedFormats,
    savedTemplate,
    savedSpacing,
    savedLanguage,
    savedPhoto,
    savedWatermark,
  };

  /**
   * One rule for the whole document: it is dirty when its text, its style or its
   * formatting differs from what was saved. Expressed as a comparison rather
   * than a flag, so reverting a change makes the document clean again — which
   * matters most for formatting, where undoing is one more click.
   */
  const settle = useCallback(
    (next: {
      edits?: ResumeEdits;
      style?: DocumentStyle;
      formats?: ResumeFormats;
      template?: TemplateId;
      spacing?: ResumeSectionSpacing;
      language?: Locale;
      /** `null` is a removal; absent leaves the photo as it is. */
      photo?: string | null;
      /** `null` is a removal; absent leaves the watermark as it is. */
      watermark?: Watermark | null;
    }) => {
      const {
        edits,
        style,
        formats,
        templateId,
        sectionSpacing,
        savedEdits,
        savedStyle,
        savedFormats,
        savedTemplate,
        savedSpacing,
        language,
        savedLanguage,
        photo,
        savedPhoto,
        watermark,
        savedWatermark,
      } = compared.current;
      const e = next.edits ?? edits;
      const st = next.style ?? style;
      const f = next.formats ?? formats;
      const t = next.template ?? templateId;
      const sp = next.spacing ?? sectionSpacing;
      const l = next.language ?? language;
      const ph = next.photo === undefined ? photo : (next.photo ?? undefined);
      const wm =
        next.watermark === undefined
          ? watermark
          : (next.watermark ?? undefined);
      setStatus((current) => {
        // A save in flight is not overwritten by the report that follows it.
        if (current === 'saving') return current;
        const stored =
          sameEdits(e, savedEdits) &&
          same(st, savedStyle) &&
          same(f, savedFormats) &&
          same(sp, savedSpacing) &&
          l === savedLanguage &&
          ph === savedPhoto &&
          same(wm, savedWatermark) &&
          t === savedTemplate;
        if (stored) return 'idle';
        /*
         * A FAILED write stays reported until one succeeds.
         *
         * The document being different from what is stored is the consequence
         * of the failure, not news that supersedes it — and this runs on every
         * re-render of the editor, so reporting it as plain "dirty" took the
         * retry away from under the candidate's cursor a frame after it
         * appeared.
         */
        return current === 'error' ? 'error' : 'dirty';
      });
    },
    [],
  );

  const setEdits = useCallback(
    (reported: ResumeEdits, shown?: ReadonlySet<string>) => {
      const next = shown
        ? withUnshownReplacements(compared.current.edits, reported, shown)
        : reported;
      setEditsState((current) => (sameEdits(current, next) ? current : next));
      settle({ edits: next });
    },
    [settle],
  );

  /**
   * What the document is handed so that it can store itself.
   *
   * Built ONCE and never rebuilt — the two functions close over a ref, not over
   * state, so nothing in this object depends on a render. That matters more
   * than it looks: this is a context value read by every editable field on the
   * page, and a value with a new identity each render would re-render the whole
   * resume on every keystroke, which is precisely the cost the feature exists
   * to avoid.
   */
  const autosave = useMemo<AutosaveContextValue>(
    () => ({
      saveNow: () => {
        request.current = 'now';
        unprompted.current = false;
      },
      saveSoon: () => {
        request.current = 'soon';
        unprompted.current = false;
      },
    }),
    [],
  );
  const { saveNow, saveSoon } = autosave;

  /*
   * The presentation controls ask for themselves.
   *
   * They are not document components and cannot reach the context the document
   * uses, so they are wired here — at the one point every one of them already
   * passes through. Deferred rather than immediate because the scale control is
   * a slider: a drag is a burst of changes with one intent behind it, exactly
   * like typing.
   */
  const setStyle = useCallback(
    (next: DocumentStyle) => {
      setStyleState(next);
      settle({ style: next });
      saveSoon();
    },
    [settle, saveSoon],
  );

  const setLanguage = useCallback(
    (next: Locale) => {
      setLanguageState(next);
      settle({ language: next });
      saveNow();
    },
    [settle, saveNow],
  );

  /* A photo is one deliberate choice, like a template: saved at once. */
  const setPhoto = useCallback(
    (next: string | null) => {
      setPhotoState(next ?? undefined);
      settle({ photo: next });
      saveNow();
    },
    [settle, saveNow],
  );

  /* Typed and dragged like a style, so saved like one: soon, not per key. */
  const setWatermark = useCallback(
    (next: Watermark | null) => {
      setWatermarkState(next ?? undefined);
      settle({ watermark: next });
      saveSoon();
    },
    [settle, saveSoon],
  );

  const selectedFormat: FieldFormat | null =
    selection === null
      ? null
      : (formatFor(formats, selection) ?? { path: selection });

  /**
   * Apply formatting to the selected field.
   *
   * A record that ends up carrying no emphasis, alignment or ink is REMOVED
   * rather than stored: clearing formatting should leave no trace, so an
   * untouched document stores nothing and the overlay stays a record of intent.
   */
  const formatSelection = useCallback(
    (patch: Partial<Omit<FieldFormat, 'path'>>) => {
      if (selection === null) return;
      setFormats((current) => {
        const existing = formatFor(current, selection) ?? { path: selection };
        const merged: FieldFormat = { ...existing, ...patch };
        // `false` is not formatting — un-bolding is the absence of bold.
        if (merged.bold === false) delete merged.bold;
        const rest = current.filter((f) => f.path !== selection);
        const next = formatIsEmpty(merged) ? rest : [...rest, merged];
        const sorted = [...next].sort((a, b) => a.path.localeCompare(b.path));
        settle({ formats: sorted });
        return sorted;
      });
      saveSoon();
    },
    [selection, settle, saveSoon],
  );

  /**
   * Record the space above a gap.
   *
   * ONE entry point for what a candidate experiences as one control, routed to
   * whichever store owns the answer: a section's space is keyed by name, an
   * entry's by path on the per-field formats it already shares with bolding and
   * alignment. The document asks for "space above this"; it never has to know
   * which of the two records that lands in.
   *
   * `none` is REMOVED rather than stored, on both sides, for the reason
   * `formatIsEmpty` exists: returning a control to where it started should
   * leave no trace, so a document whose gaps were opened and closed again
   * stores nothing. Both stores refuse a `none` entry at the schema, so this is
   * also what keeps a closed gap saveable.
   */
  const setSpace = useCallback(
    (target: SpaceTarget, space: SectionSpaceId) => {
      if ('section' in target) {
        setSectionSpacing((current) => {
          const rest = current.filter((s) => s.section !== target.section);
          const next =
            space === 'none'
              ? rest
              : [...rest, { section: target.section, space }];
          const sorted = [...next].sort((a, b) =>
            a.section.localeCompare(b.section),
          );
          settle({ spacing: sorted });
          return sorted;
        });
      } else {
        setFormats((current) => {
          const existing = formatFor(current, target.path) ?? {
            path: target.path,
          };
          const merged: FieldFormat = { ...existing, space };
          if (space === 'none') delete merged.space;
          const rest = current.filter((f) => f.path !== target.path);
          const next = formatIsEmpty(merged) ? rest : [...rest, merged];
          const sorted = [...next].sort((a, b) => a.path.localeCompare(b.path));
          settle({ formats: sorted });
          return sorted;
        });
      }
      /*
       * Deferred, not immediate. A drag is a burst of changes with one intent
       * behind it — the same bargain the scale slider makes — and the handle
       * asks for a write of its own when the pointer comes up.
       */
      saveSoon();
    },
    [settle, saveSoon],
  );

  const chooseTemplate = useCallback(
    (id: TemplateId) => {
      // The overlay is template-independent, so unsaved typing carries across a
      // switch untouched — nothing is collected, discarded, or migrated.
      setChosen(id);
      settle({ template: id });
      // A deliberate, finished choice — nothing is still arriving after it.
      saveNow();
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set('template', id);
          return next;
        },
        { replace: true },
      );
    },
    [setParams, settle, saveNow],
  );

  /*
   * A document just made in a template chosen before it existed (the landing
   * page's gallery, through the new-resume dialog). `?template=` alone only
   * SHOWS a template; adopting it here saves it, so the document keeps it even
   * if the candidate leaves before changing anything. Once per load, and only
   * when the navigation said so — a shared `?template=` link changes nothing
   * until someone chooses.
   */
  const adopted = useRef(false);
  useEffect(() => {
    if (!run || adopted.current) return;
    adopted.current = true;
    const state = location.state as { adoptTemplate?: boolean } | null;
    if (!state?.adoptTemplate || !urlTemplate.success) return;
    if (urlTemplate.data !== run.presentation?.template_id) {
      chooseTemplate(urlTemplate.data);
    }
  }, [run, location.state, urlTemplate, chooseTemplate]);

  /**
   * The document as it stands RIGHT NOW, for the code that resumes after an
   * await.
   *
   * A save takes a network round trip, and a candidate goes on typing through
   * it. Everything `save` closed over is the document as it was when the
   * request left, which is the correct thing to SEND and the wrong thing to
   * then draw a conclusion from — and the conclusion it drew was "saved".
   */
  const live = useRef({
    edits,
    style,
    formats,
    templateId,
    sectionSpacing,
    language,
    photo,
    watermark,
  });
  live.current = {
    edits,
    style,
    formats,
    templateId,
    sectionSpacing,
    language,
    photo,
    watermark,
  };

  const save = useCallback(async () => {
    if (!runId) return;
    setStatus('saving');
    const sent = {
      template_id: templateId,
      edits,
      style,
      formats,
      section_spacing: sectionSpacing,
      language,
      photo,
      watermark,
    };
    try {
      await api.putPresentation(runId, sent);
      /*
       * Accepted, so WHAT WE SENT is what is stored — the baseline is the
       * request, never the response.
       *
       * The endpoint echoes back its Zod-parsed body, and a parse rebuilds
       * objects in the SCHEMA's key order rather than the request's. These
       * comparisons are `JSON.stringify`, so a document that round-tripped
       * perfectly came back reading as different, the status settled on
       * `dirty`, and the write was made a second time. Nothing the server
       * returns is consulted here now: it owns `updated_at`, which this screen
       * does not track, and it owns nothing else in this payload.
       */
      setSavedEdits(sent.edits);
      setSavedStyle(sent.style);
      setSavedFormats(sent.formats);
      setSavedTemplate(sent.template_id);
      setSavedSpacing(sent.section_spacing);
      setSavedLanguage(sent.language);
      setSavedPhoto(sent.photo);
      setSavedWatermark(sent.watermark);
      /*
       * Then the one question a completed write can answer: has the document
       * moved on since the request left?
       *
       * `settle` steps aside while a write is in flight — it must not overwrite
       * the report the write is about to make — so this is the ONLY place the
       * status is decided for anything typed during those few hundred
       * milliseconds. Both sides of this comparison are values this app
       * produced, in the same shape, which is what makes it exact.
       */
      const now = live.current;
      setStatus(
        sameEdits(sent.edits, now.edits) &&
          same(sent.style, now.style) &&
          same(sent.formats, now.formats) &&
          same(sent.section_spacing, now.sectionSpacing) &&
          sent.language === now.language &&
          sent.photo === now.photo &&
          same(sent.watermark, now.watermark) &&
          sent.template_id === now.templateId
          ? 'saved'
          : 'dirty',
      );
    } catch {
      // The edits stay in the document: a failed save must not also lose the
      // work it failed to store.
      setStatus('error');
    } finally {
      setWritten((n) => n + 1);
    }
  }, [
    api,
    runId,
    templateId,
    edits,
    style,
    formats,
    sectionSpacing,
    language,
    photo,
    watermark,
  ]);

  /**
   * The autosave itself: a request, waited out, then honoured.
   *
   * The subtle part is what this effect is keyed on, so it is worth stating.
   * `save` is rebuilt whenever the overlay, the style, the formatting or the
   * template changes; `status` moves when the document becomes different from
   * what is stored; and `written` counts writes that have finished. Between
   * them, this effect runs **exactly when the document changes or a write
   * lands** — never on a timer, never on a request, never on a render that
   * changed nothing.
   *
   * Three properties fall out of that, and none of them needed code:
   *
   * - It cannot fire early. A structural change reaches the overlay through
   *   Craft's node map and an effect, so when the candidate's click returns the
   *   document does not yet differ from what was saved; a timer started in the
   *   handler would have stored the state BEFORE the act that asked for it.
   *   Here, the run that matters is the one the change itself causes.
   * - The delay is a debounce. Another keystroke is another `save` identity, so
   *   React tears this effect down and rebuilds it, the timer restarts, and a
   *   sentence costs one write instead of one per letter.
   * - Reverting cancels. Typing a word and deleting it again settles back to
   *   `idle`, which drops the request rather than writing an identical
   *   document.
   *
   * `saving` waits — a write is already in flight. `error` fires, and that is
   * not a retry loop: nothing here polls, so a failed write is re-attempted
   * once per thing the candidate does, and someone who keeps working is stored
   * the moment the server comes back. It stays REPORTED as an error until a
   * write succeeds, so the retry is still there for someone who stops.
   *
   * A DIFFERENT DOCUMENT IS ALWAYS WRITTEN, asked for or not. A request only
   * decides how long to wait; it is not permission. Gating the write on one was
   * a design that stranded the document in every case a request did not cover —
   * typing that landed while a write was in flight, an overlay that came back
   * from the node walk differing from the stored one — and a stranded document
   * is unsaved work with nothing on screen to press. The net gets ONE attempt
   * per clean, so a server that echoes back something other than what it was
   * given costs one extra write rather than one a second forever.
   */
  useEffect(() => {
    if (status !== 'dirty' && status !== 'error') return;

    const asked = request.current;
    if (asked === null) {
      if (unprompted.current) return;
      unprompted.current = true;
    }

    const timer = setTimeout(
      () => {
        request.current = null;
        void save();
      },
      asked === 'now' ? 0 : AUTOSAVE_SETTLE_MS,
    );
    return () => clearTimeout(timer);
  }, [status, save, written]);

  /* A clean document arms the net again. */
  useEffect(() => {
    if (status === 'idle' || status === 'saved') unprompted.current = false;
  }, [status]);

  /**
   * The document's STRUCTURAL operations, and how they are written back.
   *
   * Derived here rather than in the route, and memoized, because both halves
   * are hot props: `structural` is passed to a memoized editor and is part of
   * its remount key, and `onStructuralChange` reaches an effect's dependency
   * list. Filtering inline in the route produced a new array on every render,
   * which defeated the editor's `memo` and re-ran the reporter that feeds this
   * hook — a keystroke re-rendered the entire resume and then told itself it
   * had.
   */
  const structureKey = useMemo(
    () => JSON.stringify(edits.filter((edit) => !isSetEdit(edit))),
    [edits],
  );

  /*
   * Keyed on what the structure SAYS, not on the overlay's identity. Typing
   * makes a new `edits` array whose structural half is character-for-character
   * the one before it, and a new array here would have been a new prop on the
   * memoized editor and a new authoring context for every collection in the
   * document — a whole resume re-rendered per keystroke to hand it a list that
   * had not changed.
   */
  const structural = useMemo(
    () => edits.filter((edit) => !isSetEdit(edit)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [structureKey],
  );

  /*
   * Replacements are read out of the live overlay through a ref, so this
   * callback never changes identity. It is the same overlay either way — the
   * ref is here to keep the identity stable, not to see a different value.
   */
  const liveEdits = useRef(edits);
  liveEdits.current = edits;

  const setStructural = useCallback(
    (next: ResumeEdits) => {
      setEdits([...next, ...liveEdits.current.filter(isSetEdit)]);
      /*
       * The rail's own structural actions — declaring a section, removing one —
       * reach the overlay here rather than through a collection, so this is
       * where they ask. The document's collections ask for themselves and
       * arrive here too; a second request for the same act costs nothing,
       * because a request is an assignment and not a write.
       */
      saveNow();
    },
    [setEdits, saveNow],
  );

  /*
   * Leaving the screen writes what is outstanding.
   *
   * Without this, the debounce has a hole exactly the size of itself: type a
   * word, click through to another route inside the second, and the work is
   * gone with no navigation for `beforeunload` to catch. Read through a ref
   * because the cleanup that matters is the unmount one, which must not be
   * re-registered on every keystroke.
   */
  const outstanding = useRef<() => void>(() => undefined);
  outstanding.current = () => {
    if (status === 'dirty') void save();
  };
  useEffect(() => () => outstanding.current(), []);

  /*
   * Unsaved work is warned about rather than silently dropped — still true, and
   * now a much narrower window: it can only be reached inside the settle delay,
   * or after a save that failed.
   */
  useEffect(() => {
    if (status !== 'dirty' && status !== 'error') return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [status]);

  return {
    run,
    loadFailed,
    templateId,
    edits,
    structureKey,
    structural,
    setStructural,
    status,
    watermarked:
      !usage || exportWatermarks(usage.plan, run?.funded_by).length > 0,
    style,
    formats,
    sectionSpacing,
    language,
    setLanguage,
    photo,
    setPhoto,
    watermark,
    setWatermark,
    /* The mark this resume's file will carry (#169): the account's plan and
       what paid for the resume, by the rule the export follows. */
    brandMarks: usage ? exportWatermarks(usage.plan, run?.funded_by) : NO_MARKS,
    setSpace,
    selection,
    selectedFormat,
    setEdits,
    setStyle,
    setSelection,
    formatSelection,
    chooseTemplate,
    save,
    autosave,
  };
}

/**
 * The resume the editor STARTS from: the writer's output plus the overlay as it
 * stood when the editor last mounted.
 *
 * Recomputed only when the run or the template changes — never on a keystroke.
 * `presentedResume` structurally clones the resume and re-parses it through
 * `ResumeObjectSchema`, which is real work to do per character typed, and it was
 * work for nothing: the editor reads this once, at mount, and Craft owns the
 * document afterwards. The live overlay is read from a ref so a template switch
 * still re-projects the candidate's current edits.
 */
export function usePresentedResume(
  run: RunView | null,
  edits: ResumeEdits,
  templateId: TemplateId,
) {
  const latest = useRef(edits);
  latest.current = edits;

  /*
   * The document's STRUCTURE, as a value that changes only when it does.
   *
   * Recomputing on every keystroke is what the ref above exists to avoid, and
   * that was right for replacements — but it also meant an added entry never
   * appeared: `edits` changed, this memo did not, and the candidate saw nothing
   * until they reloaded the page. A structural change is a deliberate act a
   * handful of times per document, so re-projecting on one costs nothing and is
   * the only signal that a new entry exists.
   */
  const structure = JSON.stringify(edits.filter((edit) => !isSetEdit(edit)));

  return useMemo(() => {
    const written = run?.result?.resume_object;
    /*
     * Widened: the writer's schema omits `custom_sections` so the model cannot
     * emit a section it did not ground; everything that renders takes the full
     * resume, and the overlay is where a candidate's sections come from.
     */
    const base = written ? asResumeObject(written) : undefined;
    return base ? presentedResume(base, latest.current) : null;
    // `latest` is a ref on purpose — see the note above. Reading it here is what
    // makes a template switch carry unsaved typing without paying for it on
    // every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, templateId, structure]);
}

const NO_MARKS: readonly Watermark[] = [];
