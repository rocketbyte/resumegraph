## Decision

`PagedSheet` (`@resumekit/react`) draws every mark twice: `.tpl-pages__marks`, one per page and hidden in print, and `.tpl-watermark--print`, shown only in print. The editor hides the first and leaves the second.

- **Not by dropping the `watermarks` prop.** That removes the print layer too, so a free account could print a clean file from the editor, by hand or through the PDF button's own fallback (`useExportPdf`).
- **Not in resumekit.** The preview and shared links use the same sheet and must keep the mark; whether to show it is this screen's choice.
