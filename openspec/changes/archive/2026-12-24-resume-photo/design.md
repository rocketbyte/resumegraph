# resume-photo — Design

## Where the photo lives

In `ResumePresentation.photo`, next to the template, style and language. Not in the resume: the
resume schema is the structured output the extractor and writer produce, and a model has no photo
to give (adding the field there would also change every cached prompt).

## Why inline, and not object storage

|            | Inline `data:` URL (chosen)                                | Cloud Storage + URL                                                                                                                                |
| ---------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Serving    | nothing to serve                                           | the app authenticates with a bearer token, which an `<img>` cannot send: needs signed URLs that expire inside stored documents, or a public bucket |
| PDF export | the renderer needs no network                              | the renderer fetches a URL; an address the client chose is SSRF                                                                                    |
| Deletion   | deleted with the run, the share copy and the account       | a second store to delete from, and an orphan on every replacement                                                                                  |
| Cost       | ~30–60 KB in the run document and in each autosave request | one object per photo, plus a route and an adapter                                                                                                  |

A prepared photo is 512 px WebP, typically 30–60 KB; the cap is 300 KB, well inside the 1 MB body
limit and Firestore's document limit. Autosave sends it with the presentation; that is the cost of
one more field, paid only by resumes that have a photo.

## Validation

`isStorablePhoto` in `libs/core`: resumekit's `isSafePhotoSource` (raster `data:` or http(s))
narrowed to `data:` only and 300 KB. The route checks it after the schema parse and answers
`400 invalid_presentation`, the response an overlay that does not apply already gets.

## Sharing

`ShareVisibility.photo`, defaulted `false` in the schema so every stored share parses unchanged.
`publicCopy` drops `presentation.photo` unless it is chosen, before the copy is stored.

## Editor

`useDesignerState` holds `photo` exactly as it holds `language`: state, saved baseline, the dirty
comparison, `save`. A change saves at once (`saveNow`), like a template choice. `TemplateEditor`
passes `photo` to `DocumentPresentationProvider` and mounts `PhotoUploadProvider` only when it is
given `onPhotoChange`, so the career profile and every read-only surface draw the photo (or the
initials) and offer no control. The upload reads the prepared file as a data URL; errors go to the
app's toast.
