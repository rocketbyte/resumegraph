import type { ReactNode } from 'react';
import { PhotoUploadProvider } from '@resumekit/react';
import { MAX_STORED_PHOTO_LENGTH } from '@resumegraph/core';

/**
 * Lets the candidate give the resume a photo (`resume-photo`).
 *
 * The photo is stored INLINE, in the presentation, as the data URL of the
 * image resumekit has already prepared (a 512 px square, upright, with its
 * metadata dropped). Nothing is uploaded anywhere: the presentation's autosave
 * carries it, and it is deleted with the resume. `design.md` gives the reasons
 * against object storage; the API accepts nothing but this
 * (`isStorablePhoto`).
 *
 * Refusals are shown by resumekit beside the slot, in the app's language.
 */
export function ResumePhotoUpload({
  onChange,
  children,
}: {
  onChange: (photo: string | null) => void;
  children: ReactNode;
}) {
  return (
    <PhotoUploadProvider upload={readInline} onChange={onChange}>
      {children}
    </PhotoUploadProvider>
  );
}

function readInline(
  file: File,
  { signal }: { signal: AbortSignal },
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const photo = reader.result as string;
      /* A prepared photo is a tenth of this; one that is not would be
         refused by the API, so it is refused here, before the save. */
      if (photo.length > MAX_STORED_PHOTO_LENGTH) {
        reject(new Error('photo too large to store'));
      } else {
        resolve(photo);
      }
    };
    reader.onerror = () => reject(reader.error);
    signal.addEventListener('abort', () => reader.abort());
    reader.readAsDataURL(file);
  });
}
