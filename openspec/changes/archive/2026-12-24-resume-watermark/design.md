# resume-watermark — Design

## Two marks, two owners

| Mark                          | Who writes it                                          | Where it lives            | Who can remove it          |
| ----------------------------- | ------------------------------------------------------ | ------------------------- | -------------------------- |
| The candidate's own ("Draft") | the candidate's client                                 | `presentation.watermark`  | the candidate              |
| The brand mark                | the server, from the plan and what paid for the resume | nowhere: built per render | a plan or a paid tailoring |

The brand mark never lives on the presentation. The candidate's own client writes the
presentation through `PUT /runs/:id/presentation`, so anything stored there is the candidate's to
change. The export route builds the payload's `watermarks` from
`exportWatermarks(usage.plan, run.funded_by)` on every request, after the owner and the run are
resolved.

`exportWatermarks` is the one place the rule lives: clean when the plan grants `template_export`,
or when the run was funded by `allowance` or `credit`; the brand mark otherwise. A retired plan
keeps its grants (`billing-plans`), so it keeps its clean files.

## What paid for a resume

A reservation already knows its bucket (`Reservation.source`: the free plan's one-time `grant`, a
paid plan's monthly `allowance`, or a purchased `credit`), because `release` refunds the same one.
The tailor route now stores it on the run (`funded_by`) when it creates the run, and a retry that
draws again overwrites it with the new source. It is a scalar on the run document, so retention
and deletion already cover it.

- **Why per resume, not only per account:** a credit is sold as "one matched resume and its cover
  letter". A free account that buys one has paid for that resume, and a mark on it would be
  charging twice. A Pro account that downgrades keeps clean files for the resumes its allowance
  paid for.
- **Absent `funded_by`** (blank documents, runs from before this change) follows the account: a
  free account's file is marked, a Pro account's is clean. Nothing was drawn, so nothing paid.
- **Letters follow their run**, because the credit covers both. A letter with no run follows the
  account.
- **Shares copy the run's `funded_by`** when the link is made, so the public read decides without
  reading the run. A run's funding does not change after it finishes, and a share is only of a
  finished run. A new entitlement was considered (`clean_export`) and rejected: `template_export` already
  names what a plan sells here, and a second grant would have to be kept equal to it on every plan.

## The brand mark

`BRAND_WATERMARK` in `libs/core`: `BRAND_NAME` ("Resume Graph"), tiled, `#0071e3` (the brand
azure, `--blue-500` in `libs/ui-tokens`), opacity 0.08. Tiled, which resumekit draws tilted,
because the name then crosses every column of every layout, so no template has a corner where it
can be cropped or covered out. Lighter than a single mark would be, because it repeats: the mark
advertises and deters, and a free file must still be one a candidate can read.

## Why the mark is a picture

resumekit paints each mark on a canvas and lays it over the page as a background. Measured in
Chromium (the export's engine): a text node, a pseudo-element's `content` and an SVG background's
`<text>` all print into the PDF's text layer, scrambled by the rotation, between the candidate's
lines. An applicant tracking system would read "Resume Graph" inside a job. With the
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
the page is served like published scores, and the share's copied `funded_by`. A link created on a paid plan shows the mark once the
plan lapses, and loses it on upgrade, without re-sharing. A failed plan read shows the mark
(fail closed) and is reported, rather than failing the page.

## Editor

The style panel gains a Watermark group: a switch, text, position, colour (from the document's ink palette, like every
other colour in the panel) and opacity. Saved like `language`, through the presentation autosave. The
preview's `PagedSheet` receives `[presentation.watermark, ...brand]`, where `brand` is
`exportWatermarks(usage.plan, run.funded_by)` with the `funded_by` the run view carries: the same
marks the export draws. The download menu, for a resume whose file is marked, names the PDF "PDF
with watermark" and links to the plan that removes it. Plain text downloads on every plan, as the
free plan promises.

## Not enforced, on purpose

The editor preview and the share page are drawn in the visitor's browser, so a determined visitor
can hide the mark with developer tools before printing. That is accepted: the server never hands
a free account a clean file, and that is the boundary the plan sells.
