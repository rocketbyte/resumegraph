import { useCallback, useEffect, useRef, useState } from 'react';
import {
  toApplicationSummary,
  type ApplicationPatch,
  type ApplicationStage,
  type ApplicationSummary,
  type ApplicationView,
  type NewApplication,
} from '@resumegraph/core';
import type { ApplicationClient } from '../../api.js';

export type ApplicationsState =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; items: ApplicationSummary[] };

/** Every page of one listing; a board needs all of its cards at once. */
async function loadAll(client: ApplicationClient, archived: boolean) {
  const items: ApplicationSummary[] = [];
  let cursor: string | undefined;
  do {
    const page = await client.list({ archived, limit: 200, cursor });
    items.push(...page.items);
    cursor = page.next_cursor;
  } while (cursor);
  return items;
}

/**
 * The owner's applications, active or archived, with edits applied to the
 * screen before the server answers and undone when it refuses.
 */
export function useApplications(client: ApplicationClient, archived: boolean) {
  const [state, setState] = useState<ApplicationsState>({ status: 'loading' });
  /* One chain per application, so two quick moves reach the server in order. */
  const queues = useRef(new Map<string, Promise<unknown>>());

  const reload = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      setState({ status: 'ready', items: await loadAll(client, archived) });
    } catch {
      setState({ status: 'failed' });
    }
  }, [client, archived]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const items = state.status === 'ready' ? state.items : [];
  const current = useRef(items);
  current.current = items;

  const replace = useCallback((id: string, next: ApplicationSummary | null) => {
    setState((s) =>
      s.status !== 'ready'
        ? s
        : {
            status: 'ready',
            items: next
              ? s.items.map((i) => (i.id === id ? next : i))
              : s.items.filter((i) => i.id !== id),
          },
    );
  }, []);

  const enqueue = useCallback(<T>(id: string, work: () => Promise<T>) => {
    const previous = queues.current.get(id) ?? Promise.resolve();
    const run = previous.catch(() => undefined).then(work);
    queues.current.set(id, run);
    return run;
  }, []);

  /** Shown at once; rejects (after restoring the card) when it was not saved. */
  const moveStage = useCallback(
    (id: string, stage: ApplicationStage) => {
      const before = current.current.find((i) => i.id === id);
      if (!before || before.stage === stage) return Promise.resolve();
      const now = new Date().toISOString();
      replace(id, {
        ...before,
        stage,
        stage_history: [...before.stage_history, { stage, at: now }],
        updated_at: now,
      });
      return enqueue(id, async () => {
        try {
          replace(id, toApplicationSummary(await client.moveStage(id, stage)));
        } catch (error) {
          replace(id, before);
          throw error;
        }
      });
    },
    [client, enqueue, replace],
  );

  const create = useCallback(
    async (input: NewApplication) => {
      const view = await client.create(input);
      setState((s) =>
        s.status === 'ready'
          ? { status: 'ready', items: [toApplicationSummary(view), ...s.items] }
          : s,
      );
      return view;
    },
    [client],
  );

  const update = useCallback(
    (id: string, version: number, patch: ApplicationPatch) =>
      enqueue(id, async () => {
        const view = await client.update(id, version, patch);
        replace(id, toApplicationSummary(view));
        return view;
      }),
    [client, enqueue, replace],
  );

  /** Archiving or restoring takes the card off this view. */
  const archive = useCallback(
    async (id: string, value: boolean) => {
      await client.archive(id, value);
      replace(id, null);
    },
    [client, replace],
  );

  const remove = useCallback(
    async (id: string) => {
      await client.remove(id);
      replace(id, null);
    },
    [client, replace],
  );

  /** Keep a card in step with a change made elsewhere (the details sheet). */
  const upsert = useCallback(
    (view: ApplicationView) => {
      if (Boolean(view.archived_at) !== archived) return replace(view.id, null);
      replace(view.id, toApplicationSummary(view));
    },
    [archived, replace],
  );

  return { state, reload, moveStage, create, update, archive, remove, upsert };
}
