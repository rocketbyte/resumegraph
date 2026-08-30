import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DEFAULT_TEMPLATE_ID,
  SCALE_DEFAULT,
  TemplateIdSchema,
  formatFor,
  formatIsEmpty,
  isSetEdit,
  planHasGrant,
  type DocumentStyle,
  type FieldFormat,
  asResumeObject,
  type ResumeEdits,
  type ResumeFormats,
  type RunView,
  type TemplateId,
  type UsageView,
} from '@cvgs/core';
import {
  createAccountClient,
  createResumeClient,
  type AccountClient,
  type ResumeClient,
} from '../../api.js';
import { presentedResume } from '@cvgs/resume-templates';
import { same, sameEdits } from './serialize.js';

export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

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
  /** Whether the account's plan includes exporting a designed resume. */
  canExport: boolean;
  /** How the document is set. Always concrete, so the toolbar always has state. */
  style: DocumentStyle;
  /** Per-field formatting, empty until the candidate applies some. */
  formats: ResumeFormats;
  /** The selected field's path, or null. */
  selection: string | null;
  /** The selected field's formatting, or null when nothing is selected. */
  selectedFormat: FieldFormat | null;
  /**
   * A value that changes exactly when the document's STRUCTURE does.
   *
   * The editor freezes its projection at mount, so a new entry reaches the page
   * only through a remount — and this is what the caller keys it on.
   */
  structureKey: string;
  setEdits: (edits: ResumeEdits) => void;
  setStyle: (style: DocumentStyle) => void;
  setSelection: (path: string | null) => void;
  formatSelection: (patch: Partial<Omit<FieldFormat, 'path'>>) => void;
  chooseTemplate: (id: TemplateId) => void;
  save: () => Promise<void>;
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

  useEffect(() => {
    if (!runId) return;
    let alive = true;
    api
      .getRun(runId)
      .then((view) => {
        if (!alive) return;
        setRun(view);
        const stored = view.presentation?.edits ?? [];
        setSavedEdits(stored);
        setEditsState(stored);
        // Absent style means the template's own, which is what the default is.
        const storedStyle = view.presentation?.style ?? DEFAULT_DOCUMENT_STYLE;
        const storedFormats = view.presentation?.formats ?? [];
        setStyleState(storedStyle);
        setSavedStyle(storedStyle);
        setFormats(storedFormats);
        setSavedFormats(storedFormats);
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
    }) => {
      const e = next.edits ?? edits;
      const st = next.style ?? style;
      const f = next.formats ?? formats;
      setStatus((current) =>
        // A save in flight is not overwritten by the report that follows it.
        current === 'saving'
          ? current
          : sameEdits(e, savedEdits) &&
              same(st, savedStyle) &&
              same(f, savedFormats)
            ? 'idle'
            : 'dirty',
      );
    },
    [edits, style, formats, savedEdits, savedStyle, savedFormats],
  );

  const setEdits = useCallback(
    (next: ResumeEdits) => {
      setEditsState((current) => (sameEdits(current, next) ? current : next));
      settle({ edits: next });
    },
    [settle],
  );

  const setStyle = useCallback(
    (next: DocumentStyle) => {
      setStyleState(next);
      settle({ style: next });
    },
    [settle],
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
    },
    [selection, settle],
  );

  const chooseTemplate = useCallback(
    (id: TemplateId) => {
      // The overlay is template-independent, so unsaved typing carries across a
      // switch untouched — nothing is collected, discarded, or migrated.
      setChosen(id);
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set('template', id);
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const save = useCallback(async () => {
    if (!runId) return;
    setStatus('saving');
    try {
      const stored = await api.putPresentation(runId, {
        template_id: templateId,
        edits,
        style,
        formats,
      });
      setSavedEdits(stored.edits);
      setSavedStyle(stored.style ?? DEFAULT_DOCUMENT_STYLE);
      setSavedFormats(stored.formats ?? []);
      setStatus(sameEdits(stored.edits, edits) ? 'saved' : 'dirty');
    } catch {
      // The edits stay in the document: a failed save must not also lose the
      // work it failed to store.
      setStatus('error');
    }
  }, [api, runId, templateId, edits, style, formats]);

  // Unsaved work is warned about rather than silently dropped.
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
    structureKey: JSON.stringify(edits.filter((edit) => !isSetEdit(edit))),
    status,
    canExport: usage ? planHasGrant(usage.plan, 'template_export') : false,
    style,
    formats,
    selection,
    selectedFormat,
    setEdits,
    setStyle,
    setSelection,
    formatSelection,
    chooseTemplate,
    save,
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
     * résumé, and the overlay is where a candidate's sections come from.
     */
    const base = written ? asResumeObject(written) : undefined;
    return base ? presentedResume(base, latest.current) : null;
    // `latest` is a ref on purpose — see the note above. Reading it here is what
    // makes a template switch carry unsaved typing without paying for it on
    // every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, templateId, structure]);
}
