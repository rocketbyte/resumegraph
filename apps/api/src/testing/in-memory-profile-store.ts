import type { ProfileStore, UserProfile } from '@resumegraph/core';

/** In-memory `ProfileStore` for offline tests. */
export function createInMemoryProfileStore(): ProfileStore {
  const store = new Map<string, UserProfile>();
  return {
    async get(uid): Promise<UserProfile | null> {
      return store.get(uid) ?? null;
    },
    async upsert(profile): Promise<UserProfile> {
      // Stored as given — see the port: a field left out is a field cleared.
      store.set(profile.uid, { ...profile });
      return { ...profile };
    },
    async remove(uid): Promise<boolean> {
      return store.delete(uid);
    },
  };
}
