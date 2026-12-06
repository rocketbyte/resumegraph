# resume-photo

## Why

Eleven templates draw a portrait slot, and it can only ever show the candidate's initials. Many
markets expect a photo on a resume, and a candidate who wants one has no way to add it. resumekit
0.6.0 adds the photo to every portrait slot and hands the image to the host to store; this change
is the host side.

## What Changes

- **A photo per resume, in its presentation.** The candidate presses the portrait slot in the
  editor (or drops a file on it) to add a photo, presses again to change it, and removes it with ×.
  It shows in the editor, the read-only views, the PDF and every template with a portrait slot;
  templates without one ignore it. A resume without a photo is unchanged: the initials.
- **Stored inline.** resumekit prepares the file in the browser — a centred square, upright, at
  most 512 px, re-encoded as WebP, which drops its EXIF block — and the web app stores the result
  as a `data:` URL in `presentation.photo`, saved by the existing autosave. No new endpoint, bucket
  or adapter.
- **Only `data:` images are accepted.** `PUT /runs/:id/presentation` refuses a photo that is not a
  `data:` URL of a JPEG, PNG or WebP image of at most 300 KB. An `https:` address would make the
  PDF renderer fetch a URL the client chose, and would let a shared page load a tracking image.
- **Sharing leaves the photo out unless the owner chooses it.** The share dialog gains **Photo**
  beside Email, Phone, Location and Links, off by default; a copy published without it carries no
  photo.

## Non-goals

- A photo on the career profile, or one photo reused across resumes. Each resume chooses its own,
  as it chooses its template.
- Cropping or filters in the app. The square crop is centred; a candidate chooses a photo that
  suits it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `template-editing`: the candidate adds, changes and removes the resume's photo.
- `resume-sharing`: the owner chooses whether a link shows the photo.

## Impact

- Depends on resumekit 0.6.0 (`presentation.photo`, `PhotoUploadProvider`), pinned in
  `pnpm-workspace.yaml` in the same PR.
- `libs/core`: the storable-photo rule; `ShareVisibility.photo` (default off) and `publicCopy`.
- `apps/api`: the presentation route enforces the rule.
- `apps/web`: `useDesignerState` saves the photo like the document's language; `TemplateEditor`
  mounts the upload; the share dialog's Photo choice; messages in English and Spanish.
- No model call, no metering: editing makes no model call.
- **PII and retention:** a photo identifies a person. It is stored only inside the resume's
  presentation (Firestore, the run document) and in a share copy when the owner ticks Photo, so it
  is deleted with the resume, with the share link and with the account by the paths that already
  delete those; the personal-data export includes it as part of the presentation. It never reaches
  a model, a trace or an error report: the route opens no span and failures report codes only.
