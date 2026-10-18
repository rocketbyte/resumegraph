import { useCallback, useEffect, useState } from 'react';
import type {
  ActivityEntry,
  ApplicationPatch,
  ApplicationStage,
  ApplicationView,
  DocumentKind,
  SubmissionRequest,
} from '@resumegraph/core';
import type { ApplicationClient } from '../../api.js';

export type ApplicationState =
  | { status: 'loading' }
  | { status: 'missing' }
  | { status: 'failed' }
  | { status: 'ready'; view: ApplicationView };

/**
 * One application and its activity log. Every change re-reads the log, so a
 * stage move shows up in the notes timeline the way the server recorded it.
 */
export function useApplication(
  client: ApplicationClient,
  id: string | null,
  onChanged?: (view: ApplicationView) => void,
) {
  const [state, setState] = useState<ApplicationState>({ status: 'loading' });
  const [log, setLog] = useState<ActivityEntry[]>([]);
  const [cursor, setCursor] = useState<string | undefined>();

  const loadLog = useCallback(
    async (more?: string) => {
      if (!id) return;
      const page = await client.activity(id, more);
      setLog((current) => (more ? [...current, ...page.items] : page.items));
      setCursor(page.next_cursor);
    },
    [client, id],
  );

  const load = useCallback(async () => {
    if (!id) return;
    setState({ status: 'loading' });
    try {
      const view = await client.get(id);
      if (!view) {
        setState({ status: 'missing' });
        return;
      }
      setState({ status: 'ready', view });
      await loadLog();
    } catch {
      setState({ status: 'failed' });
    }
  }, [client, id, loadLog]);

  useEffect(() => {
    void load();
  }, [load]);

  const settle = useCallback(
    async (view: ApplicationView) => {
      setState({ status: 'ready', view });
      onChanged?.(view);
      await loadLog().catch(() => undefined);
    },
    [loadLog, onChanged],
  );

  const view = state.status === 'ready' ? state.view : null;

  return {
    state,
    log,
    hasMore: Boolean(cursor),
    loadMore: () => loadLog(cursor),
    refreshLog: () => loadLog(),
    reload: load,
    moveStage: async (stage: ApplicationStage) => {
      if (!view) return;
      await settle(await client.moveStage(view.id, stage));
    },
    update: async (patch: ApplicationPatch) => {
      if (!view) return;
      await settle(await client.update(view.id, view.version, patch));
    },
    addNote: async (text: string) => {
      if (!view) return;
      await client.addNote(view.id, text);
      await loadLog();
    },
    editNote: async (noteId: string, text: string) => {
      if (!view) return;
      await client.editNote(view.id, noteId, text);
      await loadLog();
    },
    removeNote: async (noteId: string) => {
      if (!view) return;
      await client.removeNote(view.id, noteId);
      await loadLog();
    },
    linkDocument: async (kind: DocumentKind, documentId: string) => {
      if (!view) return;
      await settle(await client.linkDocument(view.id, kind, documentId));
    },
    unlinkDocument: async (kind: DocumentKind, documentId: string) => {
      if (!view) return;
      await settle(await client.unlinkDocument(view.id, kind, documentId));
    },
    recordSubmission: async (submission: SubmissionRequest) => {
      if (!view) return;
      await settle(await client.recordSubmission(view.id, submission));
    },
    clearSubmission: async () => {
      if (!view) return;
      await settle(await client.clearSubmission(view.id));
    },
  };
}
