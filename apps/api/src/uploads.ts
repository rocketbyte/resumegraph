/** The largest file an upload route decodes: 5 MB, for intake and profile sources alike. */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** A base64 upload's bytes, or `null` when it is over `MAX_UPLOAD_BYTES`. */
export function decodeUpload(base64: string): Uint8Array | null {
  const bytes = new Uint8Array(Buffer.from(base64, 'base64'));
  return bytes.byteLength > MAX_UPLOAD_BYTES ? null : bytes;
}
