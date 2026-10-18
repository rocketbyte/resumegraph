import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  NewApplicationSchema,
  newApplicationRecord,
  type ActivityRecord,
  type ApplicationStore,
} from '@resumegraph/core';
import { createInMemoryApplicationStore } from '../dev/memory.js';
import { createFirestoreApplicationStore } from './firestore-application-store.js';

/*
 * One behaviour, two stores. The in-memory store forgives what Firestore
 * refuses (an `undefined` field, a query without its index), so the same
 * assertions run on the emulator when it is up: `pnpm nx run api:test-firestore`.
 */
function contract(name: string, make: () => ApplicationStore) {
  describe(name, () => {
    const owner = `owner-${randomUUID()}`;
    const at = (minute: number) =>
      new Date(Date.UTC(2026, 9, 16, 9, minute)).toISOString();

    async function seed(
      store: ApplicationStore,
      minute: number,
      archived = false,
    ) {
      const record = {
        ...newApplicationRecord(
          NewApplicationSchema.parse({
            title: `Role ${minute}`,
            company: 'Acme',
            location: undefined,
          }),
          { id: randomUUID(), owner_id: owner },
          new Date(at(minute)),
        ),
        archived,
      };
      await store.create(record, []);
      return record;
    }

    const note = (application_id: string, minute: number): ActivityRecord => ({
      id: randomUUID(),
      owner_id: owner,
      application_id,
      at: at(minute),
      kind: 'note',
      text: `note ${minute}`,
    });

    it('pages newest first and lists archived apart', async () => {
      const store = make();
      const a = await seed(store, 1);
      const b = await seed(store, 2);
      const c = await seed(store, 3);
      await seed(store, 4, true);

      const first = await store.list(owner, { archived: false, limit: 2 });
      expect(first.items.map((r) => r.id)).toEqual([c.id, b.id]);
      expect(first.next_cursor).toBeDefined();
      const second = await store.list(owner, {
        archived: false,
        limit: 2,
        cursor: first.next_cursor,
      });
      expect(second.items.map((r) => r.id)).toEqual([a.id]);
      expect(second.next_cursor).toBeUndefined();

      expect(
        (await store.list(owner, { archived: true, limit: 10 })).items,
      ).toHaveLength(1);
      expect(await store.countActive(owner)).toBe(3);
    });

    it('scopes every read to the owner', async () => {
      const store = make();
      const record = await seed(store, 5);
      expect(await store.get('someone-else', record.id)).toBeNull();
      expect(
        await store.mutate('someone-else', record.id, () => 'unchanged'),
      ).toBeNull();
      expect(await store.remove('someone-else', record.id)).toBe(false);
      expect(await store.get(owner, record.id)).not.toBeNull();
    });

    it('writes the record and its activity together, and removes a field', async () => {
      const store = make();
      const record = await seed(store, 6);
      const entry = note(record.id, 7);
      const updated = await store.mutate(owner, record.id, (current) => {
        const { location: _gone, ...rest } = { ...current, location: 'Berlin' };
        return {
          next: { ...rest, version: current.version + 1 },
          put: [entry],
        };
      });
      expect(updated?.version).toBe(2);
      const read = await store.get(owner, record.id);
      expect(read).not.toHaveProperty('location');
      expect(await store.getActivity(owner, record.id, entry.id)).toMatchObject(
        {
          text: 'note 7',
        },
      );
      expect(
        await store.getActivity(owner, 'another-app', entry.id),
      ).toBeNull();
    });

    it('a mutation that throws writes nothing', async () => {
      const store = make();
      const record = await seed(store, 8);
      await expect(
        store.mutate(owner, record.id, () => {
          throw new Error('refused');
        }),
      ).rejects.toThrow('refused');
      expect((await store.get(owner, record.id))?.version).toBe(1);
    });

    it('removing an application removes its log and nothing else', async () => {
      const store = make();
      const keep = await seed(store, 9);
      const drop = await seed(store, 10);
      await store.mutate(owner, drop.id, (current) => ({
        next: current,
        put: [note(drop.id, 11), note(drop.id, 12)],
      }));
      await store.mutate(owner, keep.id, (current) => ({
        next: current,
        put: [note(keep.id, 13)],
      }));

      expect(await store.remove(owner, drop.id)).toBe(true);
      expect(await store.get(owner, drop.id)).toBeNull();
      expect(
        (await store.listActivity(owner, drop.id, { limit: 10 })).items,
      ).toEqual([]);
      expect(
        (await store.listActivity(owner, keep.id, { limit: 10 })).items,
      ).toHaveLength(1);
    });

    it('erases everything an owner has', async () => {
      const store = make();
      const record = await seed(store, 14);
      await store.mutate(owner, record.id, (current) => ({
        next: current,
        put: [note(record.id, 15)],
      }));
      expect(await store.removeAllForOwner(owner)).toBeGreaterThan(0);
      expect(await store.removeAllActivityForOwner(owner)).toBeGreaterThan(0);
      expect(await store.countActive(owner)).toBe(0);
    });
  });
}

contract('in-memory application store', createInMemoryApplicationStore);

describe.runIf(process.env['FIRESTORE_EMULATOR_HOST'])('on Firestore', () => {
  contract('Firestore application store', createFirestoreApplicationStore);
});
