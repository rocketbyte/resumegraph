import type { UserProfile } from '../user.js';

/** Persistence for user profiles, keyed by `uid`. Owner-scoped by construction. */
export interface ProfileStore {
  get(uid: string): Promise<UserProfile | null>;
  upsert(profile: UserProfile): Promise<UserProfile>;
}
