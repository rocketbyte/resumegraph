# resume-watermark — Design

## Two marks, two owners

| Mark                          | Who writes it             | Where it lives            | Who can remove it   |
| ----------------------------- | ------------------------- | ------------------------- | ------------------- |
| The candidate's own ("Draft") | the candidate's client    | `presentation.watermark`  | the candidate       |
| The brand mark                | the server, from the plan | nowhere: built per render | nobody but the plan |

The brand mark never lives on the presentation. The candidate's own client writes the
presentation through `PUT /runs/:id/presentation`, so anything stored there is the candidate's to
change. The export route builds the payload's `watermarks` from `exportWatermarks(usage.plan)` on
every request, after the owner and the run are resolved.

`exportWatermarks` is the one place the rule lives: `planHasGrant(plan, 'template_export') ? [] :
[BRAND_WATERMARK]`. A retired plan keeps its grants (`billing-plans`), so it keeps its clean
files. A new entitlement was considered (`clean_export`) and rejected: `template_export` already
names what a plan sells here, and a second grant would have to be kept equal to it on every plan.

## The brand mark

`BRAND_WATERMARK` in `libs/core`: "Made with Resume Graph", diagonal, `#475569`, opacity 0.12.
Diagonal because it crosses every column of every layout, so no template has a corner where it
can be cropped out. 0.12 keeps the resume readable: the mark advertises and deters, and a free
file must still be one a candidate can read.

## Why the mark is a picture

resumekit paints each mark on a canvas and lays it over the page as a background. Measured in
Chromium (the export's engine): a text node, a pseudo-element's `content` and an SVG background's
`<text>` all print into the PDF's text layer, scrambled by the rotation, between the candidate's
lines. An applicant tracking system would read "Made with Resume Graph" inside a job. With the
canvas mark, `pdftotext` returns the same text with and without marks.

## Caching

`exportCacheKey` and `letterExportCacheKey` add `watermarks`. Without this, an account that
upgraded would be served the marked file cached before the upgrade, and an account whose plan
lapsed would keep downloading the clean one. The object path is unchanged
(`exports/<owner>/<subject>/<key>.pdf`), so retention and account deletion already cover both.

## Errors

The plan read (`usageView`) already happens on this route. If it fails the route fails as it does
today: it never falls back to a clean file. An export that renders stays reported and retried as
`export.pdf`.

## Sharing

The public read (`GET /public/resumes/:link`) adds `watermarks` from the owner's plan, read when
the page is served, like published scores. A link created on a paid plan shows the mark once the
plan lapses, and loses it on upgrade, without re-sharing. A failed plan read shows the mark
(fail closed) and is reported, rather than failing the page.

## Editor

The style panel gains a Watermark group: a switch, text, position, colour (from the document's ink palette, like every
other colour in the panel) and opacity. Saved like `language`, through the presentation autosave. The
preview's `PagedSheet` receives `[presentation.watermark, ...brand]`, the same marks the export
draws. The download menu, for an account without `template_export`, offers the PDF as "PDF with
Resume Graph watermark" and keeps the link to the plan that removes it; plain text stays behind
the plan.

## Not enforced, on purpose

The editor preview and the share page are drawn in the visitor's browser, so a determined visitor
can hide the mark with developer tools before printing. That is accepted: the server never hands
a free account a clean file, and that is the boundary the plan sells.
