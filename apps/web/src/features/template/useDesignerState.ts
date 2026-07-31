import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DEFAULT_TEMPLATE_ID,
  TemplateIdSchema,
  planHasGrant,
  type ResumeEdits,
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
import { presentedResume, sameEdits } from './serialize.js';

export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

export interface DesignerState {
  run: RunView | null;
  loadFailed: boolean;
  templateId: TemplateId;
  /** The overlay the document currently holds. */
  edits: ResumeEdits;
  status: SaveStatus;
  /** Whether the account's plan includes exporting a designed resume. */
  canExport: boolean;
  setEdits: (edits: ResumeEdits) => void;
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

  const setEdits = useCallback(
    (next: ResumeEdits) => {
      setEditsState((current) => (sameEdits(current, next) ? current : next));
      setStatus((current) =>
        // Only the document's own content decides dirtiness. A save in flight is
        // not overwritten by the edit report that follows it.
        current === 'saving'
          ? current
          : sameEdits(next, savedEdits)
            ? 'idle'
            : 'dirty',
      );
    },
    [savedEdits],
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
      });
      setSavedEdits(stored.edits);
      setStatus(sameEdits(stored.edits, edits) ? 'saved' : 'dirty');
    } catch {
      // The edits stay in the document: a failed save must not also lose the
      // work it failed to store.
      setStatus('error');
    }
  }, [api, runId, templateId, edits]);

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
    status,
    canExport: usage ? planHasGrant(usage.plan, 'template_export') : false,
    setEdits,
    chooseTemplate,
    save,
  };
}

/** The resume the editor draws: the writer's output plus the live overlay. */
export function usePresentedResume(run: RunView | null, edits: ResumeEdits) {
  return useMemo(() => {
    const base = run?.result?.resume_object;
    return base ? presentedResume(base, edits) : null;
  }, [run, edits]);
}
