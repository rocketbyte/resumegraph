import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  roundOfSuggestion,
  type CalendarConnection,
  type CalendarSuggestion,
  type CalendarSyncJob,
} from '@resumegraph/core';
import {
  createInMemoryCalendarConnectionStore,
  createInMemoryCalendarSuggestionStore,
  createInMemoryInterviewRoundStore,
  type InMemoryCalendarJobs,
} from '../dev/memory.js';
import { createFirestoreCalendarConnectionStore } from './firestore-calendar-connection-store.js';
import { createFirestoreCalendarSuggestionStore } from './firestore-calendar-suggestion-store.js';
import { createFirestoreInterviewRoundStore } from './firestore-interview-round-store.js';

/*
 * One behaviour, two stores: `pnpm nx run api:test-firestore` runs the same
 * assertions on the emulator, which refuses an `undefined` field and a query
 * without its index, and gives a transaction its real meaning.
 */
function contract(
  name: string,
  make: () => {
    rounds: ReturnType<typeof createInMemoryInterviewRoundStore>;
    connections: ReturnType<typeof createInMemoryCalendarConnectionStore>;
    suggestions: ReturnType<typeof createInMemoryCalendarSuggestionStore>;
  },
) {
  describe(name, () => {
    const at = (days: number) =>
      new Date(Date.now() + days * 86_400_000).toISOString();
    const suggestion = (
      owner_id: string,
      days: number,
      over: Partial<CalendarSuggestion> = {},
    ): CalendarSuggestion => ({
      id: randomUUID(),
      owner_id,
      event_id: randomUUID(),
      title: 'Interview',
      starts_at: at(days),
      ends_at: at(days),
      time_zone: 'UTC',
      own: false,
      etag: '"1"',
      updated: at(0),
      expires_at: at(days + 7),
      ...over,
    });
    const job = (owner_id: string, round_id: string): CalendarSyncJob => ({
      id: randomUUID(),
      owner_id,
      operation: 'sync',
      round_id,
      event_id: 'e1',
      attempts: 0,
      next_attempt_at: at(-1),
      revision: randomUUID(),
    });

    it('writes a round and its waiting change together, and settles only that change', async () => {
      const { rounds, connections } = make();
      const owner = randomUUID();
      const s = suggestion(owner, 1);
      const round = roundOfSuggestion(s, randomUUID(), new Date());
      const first = job(owner, round.id);
      await rounds.create(round, first);
      expect(await connections.listJobs(owner)).toEqual([first]);
      expect(await rounds.listByGoogleEvents(owner, [s.event_id])).toEqual([
        round,
      ]);

      const second = { ...first, revision: randomUUID() };
      await rounds.update(
        owner,
        round.id,
        (r) => ({ ...r, version: 2 }),
        () => second,
      );
      await connections.settleJob(first, null);
      expect(await connections.listJobs(owner)).toEqual([second]);
      await connections.settleJob(second, null);
      expect(await connections.listJobs(owner)).toEqual([]);

      await rounds.remove(owner, round.id, () => first);
      expect(await rounds.get(owner, round.id)).toBeNull();
      expect(
        (await connections.dueJobs(new Date(), 500)).map((j) => j.id),
      ).toContain(first.id);
      expect(await connections.removeJobs(owner)).toBe(1);
    });

    it('takes an application’s rounds with one change each', async () => {
      const { rounds, connections } = make();
      const owner = randomUUID();
      const application_id = randomUUID();
      for (const days of [1, 2]) {
        await rounds.create({
          ...roundOfSuggestion(
            suggestion(owner, days),
            randomUUID(),
            new Date(),
          ),
          application_id,
        });
      }
      expect(
        await rounds.removeForApplication(owner, application_id, (r) =>
          job(owner, r.id),
        ),
      ).toBe(2);
      expect(await rounds.listAllForOwner(owner)).toEqual([]);
      expect(await connections.removeJobs(owner)).toBe(2);
    });

    it('finds a connection by its channel and by when it is due', async () => {
      const { connections } = make();
      const owner = randomUUID();
      const connection: CalendarConnection = {
        owner_id: owner,
        connection_id: 'c1',
        state: 'connected',
        failures: 0,
        marker_salt: 's',
        markers: { abc: at(1) },
        next_sync_at: at(-1),
        channel: {
          id: `channel-${owner}`,
          token_hash: 'h',
          resource_id: 'r',
          expires_at: at(7),
        },
      };
      await connections.update(owner, (current) => {
        expect(current).toBeNull();
        return { ...connection, sync_token: undefined };
      });
      expect(await connections.findByChannel(`channel-${owner}`)).toEqual(
        connection,
      );
      expect(await connections.due(new Date(), 500)).toContain(owner);
      await connections.update(owner, (current) => {
        const { next_sync_at: _next, ...rest } = current as CalendarConnection;
        return rest;
      });
      expect(await connections.due(new Date(), 500)).not.toContain(owner);
      expect(await connections.update(owner, () => null)).toMatchObject({
        owner_id: owner,
      });
      expect(await connections.remove(owner)).toBe(true);
      expect(await connections.get(owner)).toBeNull();
    });

    it('keeps suggestions apart by owner, soonest first, and drops expired ones', async () => {
      const { suggestions } = make();
      const owner = randomUUID();
      const other = randomUUID();
      const soon = suggestion(owner, 1, { series_id: 'weekly' });
      const later = suggestion(owner, 8, { series_id: 'weekly' });
      const single = suggestion(owner, 3);
      const expired = suggestion(owner, -9);
      const theirs = suggestion(other, 1, { series_id: 'weekly' });
      await suggestions.put([later, soon, single, expired, theirs]);

      expect(await suggestions.listAllForOwner(owner)).toEqual([
        soon,
        single,
        later,
      ]);
      expect(await suggestions.listInWindow(owner, at(0), at(5))).toEqual([
        soon,
        single,
      ]);
      expect(await suggestions.countFrom(owner, at(0))).toBe(3);
      expect(await suggestions.get(owner, theirs.id)).toBeNull();
      await suggestions.remove(owner, [theirs.id]);
      expect(await suggestions.get(other, theirs.id)).toEqual(theirs);

      expect(await suggestions.removeSeries(owner, 'weekly')).toBe(2);
      expect(await suggestions.listAllForOwner(owner)).toEqual([single]);
      await suggestions.removeAllForOwner(owner);
      await suggestions.removeAllForOwner(other);
      expect(await suggestions.get(other, theirs.id)).toBeNull();
    });
  });
}

contract('in-memory calendar stores', () => {
  const jobs: InMemoryCalendarJobs = new Map();
  return {
    rounds: createInMemoryInterviewRoundStore(jobs),
    connections: createInMemoryCalendarConnectionStore(jobs),
    suggestions: createInMemoryCalendarSuggestionStore(),
  };
});

describe.runIf(process.env['FIRESTORE_EMULATOR_HOST'])('on Firestore', () => {
  contract('Firestore calendar stores', () => ({
    rounds: createFirestoreInterviewRoundStore(),
    connections: createFirestoreCalendarConnectionStore(),
    suggestions: createFirestoreCalendarSuggestionStore(),
  }));
});
