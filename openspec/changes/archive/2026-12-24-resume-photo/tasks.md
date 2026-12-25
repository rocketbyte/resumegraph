# resume-photo — Tasks

## 1. resumekit (rocketbyte/resumekit, feat/avatar-upload)

- [x] 1.1 `presentation.photo`, `isSafePhotoSource`, `PhotoUploadProvider`, `preparePhoto`, the
      photo in every portrait slot; readiness and export wait for it.
- [x] 1.2 Release 0.6.0 and pin it here.

## 2. Core and API

- [x] 2.1 `isStorablePhoto` (`data:` only, 300 KB) in `libs/core`.
- [x] 2.2 `PUT /runs/:id/presentation` refuses a photo that is not storable.
- [x] 2.3 `ShareVisibility.photo` (default off); `publicCopy` drops the photo unless chosen.

## 3. Web

- [x] 3.1 `useDesignerState`: `photo` saved like `language`.
- [x] 3.2 `TemplateEditor` / `DocumentWorkbench`: `photo`, `onPhotoChange`, `PhotoUploadProvider`
      with an inline upload and the app's toast for errors.
- [x] 3.3 Share dialog: Photo, off by default. Messages in English and Spanish.

## 4. Check

- [x] 4.1 The repo check; a photo added, saved, reloaded, exported and removed in every template
      with a portrait slot, in the running app.
