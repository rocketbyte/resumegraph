## Why

On a free resume the Resume Graph watermark is tiled over the page in the editor, behind every line the candidate is trying to read and change. The editor is for working on the resume, so its page should be clean. The mark belongs where the resume is looked at or taken away: the preview and the download.

## What Changes

- The editor draws no watermark over the page on screen, neither the Resume Graph mark nor the candidate's own ("Draft").
- The preview (`/resumes/:id`), shared links and the PDF draw both marks exactly as today.
- Printing from the editor still carries the marks. It is a way of downloading: the PDF button falls back to it when the renderer is unavailable.
- The editor's Watermark controls say where the candidate's mark appears, because it no longer shows beside them.

## Non-goals

- No change to who gets the Resume Graph mark, to how it looks, or to the server that decides it.
- No change to the download menu, which still names the PDF as watermarked.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `template-editing`: the editor's page is free of watermarks on screen. This replaces the part of `resume-watermark` (#169) that drew them there.

## Impact

- **Code**: `apps/web` only: `TemplateEditor.tsx`, `WatermarkControls.tsx` and one message in `messages/en.json` and `messages/es.json`.
- **Cost and personal data**: no LLM call, no API or stored-data change, no personal data.
- **Depends on**: `resume-watermark` (#169).
