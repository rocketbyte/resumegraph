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
 * Blob storage for original uploaded resumes and rendered artifacts. Rendered
 * artifacts support a TTL so temporary outputs expire.
 *
 * @pii Stored resume bytes are personal data.
 */
export interface ResumeFileStore {
  put(
    key: string,
    data: Uint8Array,
    opts?: PutFileOptions,
  ): Promise<StoredFileRef>;
  get(key: string): Promise<Uint8Array | null>;
  delete(key: string): Promise<void>;
}
