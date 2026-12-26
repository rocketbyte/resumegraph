import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_TEMPLATE_ID,
  MANUAL_SOURCE_ID,
  TemplateIdSchema,
  applyPresentation,
  formatFor,
  formatIsEmpty,
  type AddSourceRequest,
  type CareerProfile,
  type ConflictResolution,
  type DocumentStyle,
  type MergeProposal,
  type FieldFormat,
  type ProfileSource,
  isSetEdit,
  type ResumeEdits,
  type ResumeFormats,
  type ResumeObject,
  type TemplateId,
  withUnshownReplacements,
} from '@resumegraph/core';
import { useSearchParams } from 'react-router-dom';
import {
  createCareerProfileClient,
  type CareerProfileClient,
} from '../../api.js';
import { DEFAULT_DOCUMENT_STYLE } from '../template/useDesignerState.js';
import { same, sameEdits } from '../template/serialize.js';

/** Where the screen is, as one value rather than four booleans to reconcile. */
export type ProfileLoad = 'loading' | 'absent' | 'present' | 'failed';
/** Where an in-flight source addition is (#41). */
export type IngestState = 'idle' | 'adding' | 'reviewing' | 'applying';

export type ProfileSave =
  'idle' | 'dirty' | 'saving' | 'saved' | 'error' | 'conflict';

export interface CareerProfileState {
  load: ProfileLoad;
  profile: CareerProfile | null;
  /** The record as it currently reads — the stored resume plus unsaved typing. */
  presented: ResumeObject | null;
  save: ProfileSave;
  templateId: TemplateId;
  style: DocumentStyle;
  formats: ResumeFormats;
  selection: string | null;
  selectedFormat: FieldFormat | null;

  reload: () => void;
  /** See `DesignerState.setEdits`: `shown` keeps what the template hides. */
  setEdits: (edits: ResumeEdits, shown?: ReadonlySet<string>) => void;
  setStyle: (style: DocumentStyle) => void;
  setSelection: (path: string | null) => void;
  formatSelection: (patch: Partial<Omit<FieldFormat, 'path'>>) => void;
  chooseTemplate: (id: TemplateId) => void;
  create: (resume: ResumeObject) => Promise<void>;
  commit: () => Promise<void>;
  remove: () => Promise<void>;

  /** Folding a document or a previous resume in (#41). */
  ingest: IngestState;
  proposal: MergeProposal | null;
  ingestError: 'quota_exceeded' | 'rate_limited' | 'failed' | null;
  /** With `rate_limited`: seconds until it may be tried again. */
  ingestRetryAfterS?: number;
  addSource: (input: AddSourceRequest) => Promise<void>;
  /**
   * Send the last source again after it failed. The app is the only place
   * that input still exists — the server keeps nothing for a failed addition.
   */
  retryAddSource: () => Promise<void>;
  applyMerge: (resolutions: ConflictResolution[]) => Promise<void>;
  discardMerge: () => Promise<void>;
}

/** The candidate's own editing, as a source the panel can name. */
const MANUAL_SOURCE: ProfileSource = {
  id: MANUAL_SOURCE_ID,
  kind: 'manual',
  label: 'You typed this',
  added_at: '',
};

/**
 * Everything the Career profile screen holds around the editor.
 *
 * The important difference from `useDesignerState` is what a save means. There,
 * edits are an **overlay** stored beside the writer's output, so the grounding
 * record survives and an edit stays reversible. Here nothing generated the
 * document, so there is nothing underneath to protect: the edits ARE the record.
 *
 * The overlay still exists, briefly — `TemplateEditor` reports what changed as a
 * diff, which is the cheapest thing for it to report — but it lives only in this
 * hook. On save it is applied to the record and the result is written; the
 * overlay resets to empty. Nothing stores the candidate's career as a difference
 * against another document.
 */
export function useCareerProfile(
  client?: CareerProfileClient,
): CareerProfileState {
  const api = useMemo(() => client ?? createCareerProfileClient(), [client]);
  const [params, setParams] = useSearchParams();

  const [load, setLoad] = useState<ProfileLoad>('loading');
  const [profile, setProfile] = useState<CareerProfile | null>(null);
  const [edits, setEditsState] = useState<ResumeEdits>([]);
  const [saveState, setSaveState] = useState<ProfileSave>('idle');
  const [chosen, setChosen] = useState<TemplateId | null>(null);
  const [style, setStyleState] = useState<DocumentStyle>(
    DEFAULT_DOCUMENT_STYLE,
  );
  const [savedStyle, setSavedStyle] = useState<DocumentStyle>(
    DEFAULT_DOCUMENT_STYLE,
  );
  const [formats, setFormats] = useState<ResumeFormats>([]);
  const [savedFormats, setSavedFormats] = useState<ResumeFormats>([]);
  const [selection, setSelection] = useState<string | null>(null);
  const [reloads, setReloads] = useState(0);
  const [ingest, setIngest] = useState<IngestState>('idle');
  const [proposal, setProposal] = useState<MergeProposal | null>(null);
  const [ingestError, setIngestError] = useState<
    'quota_exceeded' | 'rate_limited' | 'failed' | null
  >(null);
  const [ingestRetryAfterS, setIngestRetryAfterS] = useState<number>();

  useEffect(() => {
    let alive = true;
    setLoad('loading');
    api
      .getCareerProfile()
      .then((found) => {
        if (!alive) return;
        setProfile(found);
        setEditsState([]);
        setSaveState('idle');
        setLoad(found ? 'present' : 'absent');
      })
      .catch(() => alive && setLoad('failed'));
    return () => {
      alive = false;
    };
  }, [api, reloads]);

  const urlTemplate = TemplateIdSchema.safeParse(params.get('template'));
  const templateId =
    chosen ?? (urlTemplate.success ? urlTemplate.data : DEFAULT_TEMPLATE_ID);

  /**
   * The record as it currently reads.
   *
   * Recomputed only when the record or the template changes — never per
   * keystroke, for the reason recorded on `usePresentedResume`: applying the
   * overlay re-parses the whole resume, and the editor reads this once at mount.
   * The live overlay comes from a ref so a template switch still carries unsaved
   * typing across.
   */
  const latestEdits = useRef(edits);
  latestEdits.current = edits;
  const presented = useMemo(() => {
    if (!profile) return null;
    return applyPresentation(profile.resume, latestEdits.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, templateId]);

  /** Dirty is a comparison, not a flag — so reverting a change cleans it again. */
  const settle = useCallback(
    (next: {
      edits?: ResumeEdits;
      style?: DocumentStyle;
      formats?: ResumeFormats;
    }) => {
      const e = next.edits ?? latestEdits.current;
      const st = next.style ?? style;
      const f = next.formats ?? formats;
      setSaveState((current) =>
        current === 'saving'
          ? current
          : e.length === 0 && same(st, savedStyle) && same(f, savedFormats)
            ? 'idle'
            : 'dirty',
      );
    },
    [style, formats, savedStyle, savedFormats],
  );

  const setEdits = useCallback(
    (reported: ResumeEdits, shown?: ReadonlySet<string>) => {
      const next = shown
        ? withUnshownReplacements(latestEdits.current, reported, shown)
        : reported;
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

  const formatSelection = useCallback(
    (patch: Partial<Omit<FieldFormat, 'path'>>) => {
      if (selection === null) return;
      setFormats((current) => {
        const existing = formatFor(current, selection) ?? { path: selection };
        const merged: FieldFormat = { ...existing, ...patch };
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

  const write = useCallback(
    async (resume: ResumeObject, sources: ProfileSource[], base: number) => {
      setSaveState('saving');
      try {
        const result = await api.putCareerProfile({
          base_version: base,
          resume,
          sources,
          /*
           * Every field the candidate has just retyped is attributed to their
           * own editing, replacing whatever supported it before. Keeping the old
           * attribution would make the record claim that an uploaded document
           * supports text the document does not contain.
           */
          provenance: (profile?.provenance ?? []).filter(
            /*
             * Only REPLACEMENTS carry a path. A structural addition has no
             * field to have supported it, so it displaces no provenance.
             */
            (p) =>
              !latestEdits.current
                .filter(isSetEdit)
                .some((e) => e.path === p.path),
          ),
          evidence: profile?.evidence ?? [],
        });
        if (!result.ok) {
          // The typing stays in the document: a refused save must not also lose
          // the work it refused to store.
          setSaveState('conflict');
          return;
        }
        setProfile(result.profile);
        setEditsState([]);
        setSavedStyle(style);
        setSavedFormats(formats);
        setSaveState('saved');
        setLoad('present');
      } catch {
        setSaveState('error');
      }
    },
    [api, profile, style, formats],
  );

  /** Create the record from the "start from scratch" form. */
  const create = useCallback(
    async (resume: ResumeObject) => {
      await write(
        resume,
        [
          {
            ...MANUAL_SOURCE,
            label: 'Started from scratch',
            added_at: new Date().toISOString(),
          },
        ],
        0,
      );
    },
    [write],
  );

  /** Save the record: the stored resume with this session's typing applied. */
  const commit = useCallback(async () => {
    if (!profile) return;
    await write(
      applyPresentation(profile.resume, latestEdits.current),
      profile.sources,
      profile.version,
    );
  }, [profile, write]);

  const remove = useCallback(async () => {
    await api.deleteCareerProfile();
    setProfile(null);
    setEditsState([]);
    setSaveState('idle');
    setLoad('absent');
  }, [api]);

  /**
   * Propose folding a source in. The record is unchanged by this.
   *
   * A refusal for a reason the candidate can act on — the allowance is spent —
   * is carried as its own state rather than a generic failure, because the two
   * need different sentences and only one of them is worth a retry.
   */
  const lastSource = useRef<AddSourceRequest | null>(null);
  const addSource = useCallback(
    async (input: AddSourceRequest) => {
      lastSource.current = input;
      setIngest('adding');
      setIngestError(null);
      try {
        const result = await api.addSource(input);
        if (!result.ok) {
          setIngestRetryAfterS(
            result.reason === 'rate_limited' ? result.retryAfterS : undefined,
          );
          setIngestError(
            result.reason === 'no_career_profile' ? 'failed' : result.reason,
          );
          setIngest('idle');
          return;
        }
        if ('created' in result) {
          /*
           * The first source: there was no record to merge against, so the
           * resume became the record. Nothing to review — show it.
           */
          setProfile(result.created);
          setProposal(null);
          // The screen was showing the empty state; the record exists now.
          setLoad('present');
          setIngest('idle');
          return;
        }
        setProposal(result.proposal);
        setIngest('reviewing');
      } catch {
        setIngestError('failed');
        setIngest('idle');
      }
    },
    [api],
  );

  const retryAddSource = useCallback(async () => {
    if (lastSource.current) await addSource(lastSource.current);
  }, [addSource]);

  const applyMerge = useCallback(
    async (resolutions: ConflictResolution[]) => {
      if (!proposal) return;
      setIngest('applying');
      try {
        const updated = await api.applyMerge(proposal.merge_id, {
          resolutions,
        });
        setProfile(updated);
        setEditsState([]);
        setProposal(null);
        setIngest('idle');
        setLoad('present');
      } catch {
        setIngestError('failed');
        setIngest('reviewing');
      }
    },
    [api, proposal],
  );

  const discardMerge = useCallback(async () => {
    if (!proposal) return;
    const id = proposal.merge_id;
    setProposal(null);
    setIngest('idle');
    // Best effort: a proposal the server keeps expires on its own, and the
    // candidate has already said they are done with it.
    await api.discardMerge(id).catch(() => undefined);
  }, [api, proposal]);

  // Unsaved work is warned about rather than silently dropped.
  useEffect(() => {
    if (
      saveState !== 'dirty' &&
      saveState !== 'error' &&
      saveState !== 'conflict'
    )
      return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saveState]);

  return {
    load,
    profile,
    presented,
    save: saveState,
    templateId,
    style,
    formats,
    selection,
    selectedFormat,
    reload: () => setReloads((n) => n + 1),
    setEdits,
    setStyle,
    setSelection,
    formatSelection,
    chooseTemplate,
    create,
    commit,
    remove,
    ingest,
    proposal,
    ingestError,
    ingestRetryAfterS,
    addSource,
    retryAddSource,
    applyMerge,
    discardMerge,
  };
}
