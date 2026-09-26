# Design — resume-translation

## D1. Versions, lineage and the main resume

```
resume_versions/{run_id}__{language}
  run_id, owner_id, language,
  resume         ← the finished resume in that language (as shown)
  content_hash   ← sha256 of that resume
  lineage        ← the content state it translates (see below)
  memory?        ← { from: language, pairs: [source, target][] } it was produced with
  updated_at
```

The **main resume** is still the run's `result` plus its `presentation`. The run gains
`content_language` (absent until known).

**Switching main L → target X:**

1. `shown` = the main as seen (`shownResume`); `h` = hash of `shown`.
2. The current lineage `g` is the saved L version's lineage if that version's `content_hash`
   equals `h`, because the main is unchanged since it was saved. Otherwise `g = h`: the main
   has changed, and that is a new content state.
3. L is saved as a version (`shown`, `h`, `g`). Its memory is kept.
4. If the X version exists and its lineage is `g`, it is **reused**: no reservation, no model.
5. Otherwise one `translation` is reserved and `shown` is translated to X, using memory.
   X is saved with lineage `g`.
6. X becomes the main:
   - its writer fields become `result.resume_object`;
   - its candidate-only sections and headings become the presentation's edits, in the same
     shape `carryFromRecord` produces;
   - template, style, formats and spacing are kept;
   - `presentation.language` is X when the template has a catalog for it, otherwise English;
   - `content_language` is set to X.

When `content_language` is unknown (every resume before this change), the model's reply names
the source language. The original is saved under that language before X becomes main, so
switching back to it is free.

## D2. What is translated

Collected into a flat list of `[path, text]`:

- `headline`, `summary`, `contact.location`;
- for each experience: `title`, `location` and each bullet;
- skill categories and items;
- education `degree`, `field` and `location`;
- certifications;
- achievements, courses and passions (title and description);
- language names;
- custom section headings, and each entry's title, detail and bullets;
- renamed section headings.

For targets without a template catalog, the default English heading of every section on the
page is added, and written back as `section_headings`.

**Never sent:** name, email, phone, URLs, employers, schools, dates, tech, ids.

Strings are deduplicated and trimmed. The empty string is never sent.

## D3. Translation memory

A string is reused rather than sent when either:

- the X version's memory is **from L** and holds that string as a source; or
- the saved L version's memory is **from X** and holds that string as a target. This is the
  reverse direction: text translated X → L and then edited back.

Only misses go to the model. Memory is replaced on each regeneration by the pairs of the
current content, so it never grows past one resume per version.

## D4. The model call

`resume_translator` sends one message: the target language, the source language if it is
known, and a JSON array of strings. The output schema is
`{ source_language, translations: string[] }`, and the count is checked in code. A mismatch
is a `ValidationError`, so the repair loop re-asks: the provider cannot enforce an array
length, so it is stated in the field description.

The model is instructed to keep proper nouns, product and technology names, acronyms, numbers
and metrics, and to add and remove nothing. Thinking is off, and it routes to
`routing.translatorModel`.

## D5. Metering, failure, cost signal

- **Reservation.** One `translation` unit is reserved before the call and released if it fails.
  Saved versions reserve nothing.
- **Failure.** Reported as `run.translate` (retry `resend`). A busy provider is `503 model_busy`.
- **Usage log.** `[usage]` is logged per call, with token counts only.
