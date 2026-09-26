import type { UserProfile } from '../user.js';

/** Persistence for user profiles, keyed by `uid`. Owner-scoped by construction. */
export interface ProfileStore {
  get(uid: string): Promise<UserProfile | null>;
  /**
   * Writes the profile as given — the stored record afterwards is exactly this
   * object. Callers pass a complete profile (read, modify, write), so a field
   * left out is a field cleared. A merging write could not express clearing a
   * name at all, and "the record is what I last wrote" is the simpler contract
   * to reason about.
   */
  upsert(profile: UserProfile): Promise<UserProfile>;
  /** Delete the profile; yields whether there was one. Account deletion only. */
  remove(uid: string): Promise<boolean>;
}
