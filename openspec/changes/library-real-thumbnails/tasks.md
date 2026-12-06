# library-real-thumbnails — Tasks

- [x] 1.1 `ResumeThumbnail`: fetch the run once the card is on screen; draw its template read only,
      scaled to the card; fall back to the template drawing.
- [x] 1.2 `DocumentCard` loads it lazily for finished runs.
- [x] 1.3 The repo check; the library looked at in the running app.
- [x] 2.1 `RunSummary.updated_at`, listed by both run stores without a second write.
- [x] 2.2 `thumbnailCache`: per-version, in-memory, shared, three at a time, none on save-data.
