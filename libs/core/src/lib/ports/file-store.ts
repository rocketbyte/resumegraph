export interface PutFileOptions {
  contentType?: string;
  /** seconds until a rendered artifact is eligible for deletion (TTL) */
  ttlSeconds?: number;
}

export interface StoredFileRef {
  key: string;
  /** ISO timestamp after which the artifact expires, when a TTL was set */
  expires_at?: string;
}

/**
 * Blob storage for rendered artifacts, which support a TTL so they expire.
 * Uploaded originals are not stored (`data-retention`, #28).
 *
 * @pii Rendered documents are personal data.
 */
export interface ResumeFileStore {
  put(
    key: string,
    data: Uint8Array,
    opts?: PutFileOptions,
  ): Promise<StoredFileRef>;
  get(key: string): Promise<Uint8Array | null>;
  delete(key: string): Promise<void>;
  /** Delete every object whose key starts with `prefix`; yields how many. */
  deletePrefix(prefix: string): Promise<number>;
}
