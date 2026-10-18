import type {
  PutFileOptions,
  ResumeFileStore,
  StoredFileRef,
} from '@resumegraph/core';
import { getBucket } from '../firebase.js';

/**
 * `ResumeFileStore` over the Admin Cloud Storage bucket. Objects are private
 * (Storage rules default-deny; server-mediated only). Rendered artifacts record
 * their expiry in metadata; the bucket lifecycle (`storage.lifecycle.json`) is
 * what deletes them.
 */
export function createCloudStorageFileStore(): ResumeFileStore {
  return {
    async put(key, data, opts?: PutFileOptions): Promise<StoredFileRef> {
      const file = getBucket().file(key);
      let expires_at: string | undefined;
      const metadata: Record<string, string> = {};
      if (opts?.ttlSeconds) {
        expires_at = new Date(
          Date.now() + opts.ttlSeconds * 1000,
        ).toISOString();
        metadata['cvgs_expires_at'] = expires_at;
      }
      await file.save(Buffer.from(data), {
        contentType: opts?.contentType,
        metadata: { metadata },
      });
      return expires_at ? { key, expires_at } : { key };
    },
    async get(key): Promise<Uint8Array | null> {
      const file = getBucket().file(key);
      const [exists] = await file.exists();
      if (!exists) return null;
      const [buffer] = await file.download();
      return new Uint8Array(buffer);
    },
    async delete(key): Promise<void> {
      await getBucket().file(key).delete({ ignoreNotFound: true });
    },
    async deletePrefix(prefix): Promise<number> {
      const [files] = await getBucket().getFiles({ prefix });
      await Promise.all(
        files.map((file) => file.delete({ ignoreNotFound: true })),
      );
      return files.length;
    },
  };
}
