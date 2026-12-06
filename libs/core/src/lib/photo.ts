import { isSafePhotoSource } from '@resumekit/schema';

/**
 * The largest photo a presentation stores.
 *
 * resumekit prepares a photo as a 512 px WebP square, typically 30–60 KB as a
 * data URL; 300 KB is room for any honest one in another raster type, and
 * keeps a run document and its autosave request far inside their limits.
 */
export const MAX_STORED_PHOTO_LENGTH = 300_000;

/**
 * Whether a presentation may store this photo (`resume-photo`).
 *
 * INLINE ONLY. resumekit also draws an `https:` address, and this product
 * refuses one: the PDF is rendered on the server, so an address the client
 * chose is a request the renderer would make to wherever it points (SSRF), and
 * on a shared page it is an image that reports every view to a stranger. A
 * `data:` image needs no request at all, and is deleted with the document
 * that holds it.
 */
export function isStorablePhoto(photo: string): boolean {
  return (
    photo.startsWith('data:image/') &&
    photo.length <= MAX_STORED_PHOTO_LENGTH &&
    isSafePhotoSource(photo)
  );
}
