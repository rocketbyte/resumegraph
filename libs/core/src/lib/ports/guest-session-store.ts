/**
 * When each guest started and when their work expires (`guest_sessions/{uid}`,
 * #117). Ids and timestamps only — never content.
 */
export interface GuestSession {
  uid: string;
  created_at: string;
  expires_at: string;
}

export interface GuestSessionStore {
  /** Record the guest's session if it is not recorded yet. Idempotent. */
  touch(uid: string, now: Date): Promise<void>;
  /** Sessions whose expiry is at or before `now`, oldest first. */
  expired(now: Date, limit: number): Promise<GuestSession[]>;
  /** Forget the session record. Resolves when it is already gone. */
  remove(uid: string): Promise<boolean>;
}
