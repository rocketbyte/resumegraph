import type { Reminder } from '../reminder.js';

/**
 * Persistence for reminders (`application-reminders`, #127). Owner-scoped.
 *
 * @pii a reminder's title is the owner's own words.
 */
export interface ReminderStore {
  create(reminder: Reminder): Promise<void>;
  /** Null when missing OR another owner's. */
  get(owner_id: string, id: string): Promise<Reminder | null>;
  /** Open reminders, soonest due first — at most the account cap. */
  listOpen(owner_id: string): Promise<Reminder[]>;
  /** Any status, due in `[from, to)`, soonest first. */
  listInWindow(owner_id: string, from: string, to: string): Promise<Reminder[]>;
  listForApplication(
    owner_id: string,
    application_id: string,
  ): Promise<Reminder[]>;
  listAllForOwner(owner_id: string): Promise<Reminder[]>;
  countOpen(owner_id: string): Promise<number>;
  update(
    owner_id: string,
    id: string,
    fn: (current: Reminder) => Reminder | 'unchanged',
  ): Promise<Reminder | null>;
  remove(owner_id: string, id: string): Promise<boolean>;
  removeForApplication(
    owner_id: string,
    application_id: string,
  ): Promise<number>;
  removeAllForOwner(owner_id: string): Promise<number>;
}
