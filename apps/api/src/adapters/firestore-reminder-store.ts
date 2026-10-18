import type { Query } from 'firebase-admin/firestore';
import type { Reminder, ReminderStore } from '@resumegraph/core';
import { getDb } from '../firebase.js';
import { stored } from './firestore-application-store.js';
import { deleteMatching } from './firestore-erase.js';

const COLLECTION = 'reminders';

const soonest = (a: Reminder, b: Reminder) =>
  a.due_sort.localeCompare(b.due_sort) || a.id.localeCompare(b.id);

/**
 * `ReminderStore` backed by Firestore (`reminders/{id}`). Indexed on
 * `owner_id + status + due_sort` for the open list and `owner_id + due_sort`
 * for the calendar's window.
 */
export function createFirestoreReminderStore(): ReminderStore {
  const reminders = () => getDb().collection(COLLECTION);
  const owned = (r: Reminder | undefined, owner_id: string) =>
    r && r.owner_id === owner_id ? r : null;
  const all = async (query: Query) =>
    (await query.get()).docs.map((d) => d.data() as Reminder);

  return {
    async create(reminder) {
      await reminders().doc(reminder.id).create(stored(reminder));
    },
    async get(owner_id, id) {
      return owned(
        (await reminders().doc(id).get()).data() as Reminder | undefined,
        owner_id,
      );
    },
    async listOpen(owner_id) {
      return all(
        reminders()
          .where('owner_id', '==', owner_id)
          .where('status', '==', 'open')
          .orderBy('due_sort'),
      );
    },
    async listInWindow(owner_id, from, to) {
      return all(
        reminders()
          .where('owner_id', '==', owner_id)
          .where('due_sort', '>=', from)
          .where('due_sort', '<', to)
          .orderBy('due_sort'),
      );
    },
    async listForApplication(owner_id, application_id) {
      return (
        await all(
          reminders()
            .where('owner_id', '==', owner_id)
            .where('application_id', '==', application_id),
        )
      ).sort(soonest);
    },
    async listAllForOwner(owner_id) {
      return (await all(reminders().where('owner_id', '==', owner_id))).sort(
        soonest,
      );
    },
    async countOpen(owner_id) {
      const snap = await reminders()
        .where('owner_id', '==', owner_id)
        .where('status', '==', 'open')
        .count()
        .get();
      return snap.data().count;
    },
    async update(owner_id, id, fn) {
      const ref = reminders().doc(id);
      return getDb().runTransaction(async (tx) => {
        const current = owned(
          (await tx.get(ref)).data() as Reminder | undefined,
          owner_id,
        );
        if (!current) return null;
        const next = fn(current);
        if (next === 'unchanged') return current;
        tx.set(ref, stored(next));
        return next;
      });
    },
    async remove(owner_id, id) {
      const ref = reminders().doc(id);
      if (!owned((await ref.get()).data() as Reminder | undefined, owner_id))
        return false;
      await ref.delete();
      return true;
    },
    async removeForApplication(owner_id, application_id) {
      return deleteMatching(
        reminders()
          .where('owner_id', '==', owner_id)
          .where('application_id', '==', application_id),
      );
    },
    async removeAllForOwner(owner_id) {
      return deleteMatching(reminders().where('owner_id', '==', owner_id));
    },
  };
}
