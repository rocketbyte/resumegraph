# Design — executive-template

## Context

Everything since #29 has been built on one claim: a template is a **renderer over
`ResumeObject`**, the presentation overlay is template-independent, and switching
costs nothing. With one template in the catalog that claim was untested. This
change is the test as much as it is a feature.

## Goals / Non-Goals

**Goals**

- A second template faithful to the reference, sharing the editor, the overlay
  and the paginator without special-casing any of them.
- Its own honest ATS guarantees, not Harvard's copied over.
- Stored, so an operator can order or disable it without a deploy.

**Non-Goals**

- New domain fields, a per-template date format, any LLM change (see proposal).

## Decisions

### 1. The gap the reference exposes, named rather than papered over

Two things the reference prints have no source in `ResumeObject`:

**A location per experience and education entry.** `ExperienceSchema` holds
company, title, start, end, bullets and tech; the reference prints
`Doral Health & Wellness - New York, USA`. The location is simply not there, so
the template renders the company alone.

**Languages as a list.** There is no `languages` field. The reference devotes a
section to it.

Both could be fixed by adding fields — and both would change the **writer's
structured-output schema**, which is the model's contract. That means a prompt
change, a cost change, a fabrication surface (a model asked for languages will
supply them whether or not the resume evidences any), and a `domain-model`
delta. None of that belongs to a template.

So languages are read from the `skills` group whose category names them, which
is where a writer already puts them and where the candidate's own resume had
them. The section renders when that group exists and is omitted when it does not
— the same rule every other section follows.

_What this costs:_ a resume with no such group shows no Languages section. That
is the honest outcome; the alternative is a heading over nothing.

### 2. The colour belongs to the header, not the page

An earlier draft framed every sheet in navy, which the document could not do
itself — it is one continuous flow, so a border on it draws once around the whole
column and aligns with no page. That took a decoration hook on `PagedSheet`.

Both are gone. The page is white, like paper, and the band is the only coloured
thing on it. The hook went with the frame rather than being left behind: an
extension point with no user is machinery every later reader has to understand
for nothing, and it is three lines to reintroduce the day a template wants it.

### 3. ATS guarantees are per template, and this one's are different

Harvard promises a single column. Executive cannot, and must not say so.

Its skills list is genuinely two columns — but implemented as CSS `columns` over
**one** `<ul>`, so the DOM order and therefore the extracted text stay linear. A
parser reads the same sequence a single-column list would give. That is worth
stating precisely, because "two columns" is otherwise a reason to distrust a
resume, and the distinction between visual columns and structural ones is exactly
what makes this safe.

The navy header carries white text, which disappears on paper if the browser
declines to print backgrounds. `print-color-adjust: exact` forces it, and the
guarantee list says the header prints its colour rather than leaving a candidate
to find out.

### 4. The same paths, so the overlay is proved template-independent

Every editable field addresses the same `ResumeObject` path Harvard uses. A
candidate who edits a bullet in Harvard and switches to Executive sees the edit,
because the overlay names `experience.0.bullets` and neither template's structure
enters into it.

This is asserted by a test that switches templates and checks the edit survives —
the property #29 designed for and could not previously demonstrate.

### 5. Stored as configuration, seeded by a command

`seed-templates` writes the `templates/{id}` documents idempotently. A command,
not a startup hook, for the reason `sync-payment-plans` gives: provisioning as a
side effect of a cold start is how a preview deploy writes into shared state.

The catalog remains what decides a template EXISTS; the documents only decide how
it is offered.

## Risks / Trade-offs

| Risk                                                        | Mitigation                                                               |
| ----------------------------------------------------------- | ------------------------------------------------------------------------ |
| White-on-navy vanishes when backgrounds are not printed     | `print-color-adjust: exact`, and the guarantee list says so              |
| Two columns read as an ATS risk                             | CSS columns over one list, so extracted text is linear; asserted by test |
| A resume with no languages group shows no Languages section | Correct behaviour — every section omits rather than renders empty        |
| Entry locations silently absent                             | Named here and in the proposal as a domain gap, not a rendering bug      |

## Migration Plan

None. Adding a catalog entry makes the template offered; stored presentations are
untouched and apply to it unchanged.

## Open Questions

Whether `ResumeObject` should gain `languages` and per-entry `location` is a real
question for `domain-model`, deliberately not answered by a template change.
