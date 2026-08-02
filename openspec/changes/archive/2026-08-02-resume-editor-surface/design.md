# Design — resume-editor-surface

## Context

#29 built the editor, #30 gave it formatting and pages, and neither spent any
time on the surface around them. The result is a working editor behind four
bands of chrome, with its primary action parked in the middle of the screen and
no export at all.

The one non-cosmetic question in this change is where template metadata lives.
`libs/core` currently owns the whole catalog, which makes it verifiable and
makes the PDF renderer and the toolbar agree — and also means an operator cannot
turn a template off without a deploy.

## Goals / Non-Goals

**Goals**

- A screen that shows the document first and names itself honestly.
- Save and export together, at the end of one bar, with real formats.
- A chooser that reads as a chooser and has room for template #2.
- Availability and ordering configurable without a deploy.

**Non-Goals**

- A `.docx` renderer, a second template, an admin UI (see proposal).

## Decisions

### 1. Configuration layers over the catalog; it does not replace it

Two kinds of fact are tangled up in "template metadata", and they have opposite
requirements.

**Renderer-bound facts** — the id, the page size, the ATS guarantees — describe
what the code _does_. `harvard` renders a single column at US Letter because
`HarvardDocument` and `harvard.css` say so. Putting those in a database lets the
two disagree: a row could advertise "no tables" for a renderer that emits one,
and the product's central claim would be a string somebody typed. `template.spec.ts`
asserts these today precisely because they are code.

**Operator decisions** — is this offered, in what order, is it featured, does it
carry a badge — describe what the _business_ wants this week. They change
without any code changing, and needing a deploy for them is the actual
complaint.

So Firestore holds only the second kind, and `resolveTemplates(catalog, config)`
is a **pure function in `libs/core`** that layers one over the other. The catalog
remains the set of templates that exist; configuration decides which of them a
candidate is offered.

_What this costs:_ adding a template is still a deploy. That is correct — a
template without a renderer is a row that draws nothing.

### 2. Resolution always yields at least one template

`resolveTemplates` refuses to return an empty list. If configuration disables
everything — a bad seed, a typo, a half-finished migration — the catalog default
is offered regardless.

An editor with no template to choose is not a degraded screen, it is a broken
one, and the failure would arrive through data rather than code, where no test
would catch it. The same rule covers the store being unreachable: no config is
the same as no overrides.

### 3. Disabling removes a template from the chooser, never from a document

A stored presentation naming a disabled template still renders in it. Disabling
is "stop offering this", not "restyle everybody who picked it" — a candidate
returning to a saved résumé must find the document they left, and an operator
toggling a flag should not be able to silently rewrite existing work.

### 4. The rail is a chooser, then a description, then reassurance

The three blocks answer different questions and are ordered by when they are
asked: _which one?_ (the cards), _what is this one?_ (its description), _can I
trust it?_ (the ATS guarantees). Reassurance goes last because it is read once
and then never again, while the chooser is the reason the rail exists.

### 5. Export is a menu, and it says what it cannot do

Word is listed and disabled rather than omitted. A candidate whose employer
wants `.docx` learns it here in one second; leaving it out means they search the
UI, then the docs, then support. Naming the gap is cheaper than the gap being
discovered.

The menu's entries are data, so #32 (server PDF) and #33 (LaTeX) become entries
rather than a redesign.

### 6. The new collection needs no security rule

`templates/{id}` is product configuration with no owner and no personal data,
and the browser never reads Firestore directly — it calls `GET /templates`,
served by the Admin SDK, which bypasses rules entirely. Adding an allow rule
would widen access for no caller.

This is the same reasoning `firestore.rules` already records for the payment
collections, and it is written down here for the same reason: the absence of a
rule should look deliberate, not forgotten.

## Risks / Trade-offs

| Risk                                                                  | Mitigation                                                                                          |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Config and catalog drift, so a template is offered that cannot render | The catalog is the set of templates that exist; config for an unknown id is ignored, never additive |
| An operator disables everything                                       | `resolveTemplates` guarantees a non-empty result (Decision 2)                                       |
| A saved résumé uses a disabled template                               | It still renders (Decision 3); disabling affects the chooser only                                   |
| The old `/design` link breaks                                         | It redirects, permanently, to `/editor`                                                             |
| Firestore unreachable when the editor loads                           | No config means catalog defaults; the editor opens and works                                        |

## Migration Plan

None required. The `templates` collection may be empty — that is the default
state and yields exactly today's behaviour. Stored presentations are untouched.

## Open Questions

None blocking. Whether `featured`/`badge` should also drive the marketing site's
template section is deferred until that section exists.
