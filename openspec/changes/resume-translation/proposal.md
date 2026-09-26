# resume-translation

## Why

A candidate applying abroad needs the same resume in another language. Today the only language
control is the editor's **Document language**, which switches the template's printed labels
between English and Spanish. It never translates what the candidate wrote. Rewriting a whole
resume by hand, per language, is the work this product exists to remove.

## What Changes

- **A Translate menu in the resume preview**, beside Export. It lists 18 major languages by
  their own names (English, Español, Français, Deutsch, Português, Italiano, Nederlands, Polski,
  Română, Русский, Українська, Türkçe, Svenska, 中文, 日本語, 한국어, हिन्दी, Bahasa Indonesia).
  Each shows its state:
  - **Current** — the language the resume is in now;
  - **Saved** — a version already generated for this exact content, so switching is instant and
    free;
  - **Outdated** — generated before the resume changed, so it will be regenerated;
  - nothing — it will be translated, and uses one translation from the allowance.
- **Switching makes the target the main resume.** The last language switched to is what the
  preview, the editor and the export show. Template, style and spacing are kept. Section
  headings are translated. The template's printed labels follow the language wherever the
  template has a catalog for it (English, Spanish).
- **Every language version is kept internally** (`resume_versions`, one per run and language),
  so switching back costs nothing.
- **Change tracking.** Each version records a content hash and the **lineage** it belongs to: the
  state of the content it is a translation of.
  - Switching from an unchanged main keeps its lineage, so every version in that lineage is
    reused as is.
  - Any edit in any language gives the main a new lineage, so every other version is outdated
    and is regenerated the next time it is chosen.
- **Cost, kept as low as it can be:**
  - **Nothing is spent on a saved version.** No model call and no allowance.
  - **Only text is sent.** The fields worth translating go out as a flat list. Names, emails,
    phones, URLs, employers, schools, dates and technologies are never sent, so they can never
    change.
  - **Repeated strings are sent once.**
  - **Translation memory.** When an outdated version is regenerated, every string translated
    before is reused, including in the reverse direction. After editing one bullet, only that
    bullet is sent.
  - **The cheapest capable tier.** Routed to the extractor tier (`CVGS_TRANSLATOR_MODEL`,
    default Haiku). The output is the translated strings alone, with no JSON keys, no echoed
    structure, and thinking off.
- **Metered like other model work, on its own allowance** (`translation`): Free 5, Starter 50,
  Pro 200 a month. It never draws the tailoring allowance or credits. A failed translation is
  refunded.

## Non-goals

- **Right-to-left languages** (Arabic, Hebrew, Persian, Urdu). Templates lay out left-to-right.
  RTL needs template work first.
- **Translating dates, names, contact details, employers or technologies.** They are facts, and
  never leave the resume.
- **A second template catalog per language.** Headings are translated as content, so any
  language reads correctly without a new catalog.
- **Automatic re-translation after an edit.** Versions are regenerated only when chosen, so an
  edit costs nothing until someone asks for the other language.

## Impact

- **Capabilities.** Introduces `resume-translation`. Modifies `usage-metering` (a third
  allowance).
- **Code.**
  - `libs/core`: `translation.ts` (languages, text extraction and application, lineage), the
    `ResumeVersionStore` port, `translation` in the plan catalog, usage and view.
  - `libs/agents`: the `resume_translator` node.
  - `apps/api`: `GET /runs/:id/languages`, `POST /runs/:id/language`, the Firestore adapter for
    `resume_versions`, the meter, and a failure process `run.translate` (retry `resend`).
  - `apps/web`: the Translate menu on the preview.
- **Adapter ownership.** This change owns the `ResumeVersionStore` → Firestore
  `resume_versions` adapter.
- **Cost.** One extractor-tier call per new or outdated language, sized to the text that changed.
- **PII.** A translated resume is the same personal data in another language.
  - _Retention:_ it is stored per run and language until the run or the account is deleted.
  - _Deletion:_ deleting a run deletes its versions, and account deletion erases the collection.
  - _Export:_ it is included in the personal-data export.
  - _Inventory:_ it is declared in the data inventory.
