import type { ProfileStore, UserProfile } from '@cvgs/core';

/** In-memory `ProfileStore` for offline tests. */
export function createInMemoryProfileStore(): ProfileStore {
  const store = new Map<string, UserProfile>();
  return {
    async get(uid): Promise<UserProfile | null> {
      return store.get(uid) ?? null;
    },
    async upsert(profile): Promise<UserProfile> {
      const merged = { ...store.get(profile.uid), ...profile };
      store.set(profile.uid, merged);
      return merged;
    },
  };
}
