# resume-date-order

## Why

The product tells the writer to date a résumé correctly and never checks that the candidate did.

`GUIDE` — the digest every agent is given — carries two rules from the knowledge base:

- `reverse-chronological`: _"List experience and education in reverse chronological order."_
  Rationale: _"Recruiters expect the most recent, most relevant role first within a six-second scan."_
- `date-format`: _"Show dates as YYYY-MM and use 'Present' for the current role."_

Both bind the **writer**. Neither binds the **editor**, where a candidate can now add a role, drag
it anywhere, and type any date into it. Nothing says a word. A résumé can be saved, exported and
sent with a role that ends before it starts, or with 2019 sitting above 2024 — and the first reader
to notice is the recruiter doing the six-second scan the rule is about.

This is not hypothetical: the reordering that makes it possible is the one `document-collections`
shipped, and the date fields education can be typed into are the ones `a97dcc1` added.

## What Changes

- **Dates are checked for chronological sense**, against the two rules already documented rather
  than against a new opinion:
  - a range that ends before it starts;
  - entries out of reverse-chronological order within their section.

- **The editor says so where the problem is** — on the date itself, not in a panel listing
  problems elsewhere. Friendly and non-blocking: nothing is refused, nothing is auto-corrected, and
  a résumé with an odd but deliberate history can be saved exactly as typed. A candidate who means
  it is not required to argue with the product.

- **The check is a pure function over the résumé** (`libs/core`), so the same answer is available
  to anything that later wants it and no rule lives in a component.

- **It reaches the fields through the path they already have.** Issues are keyed by
  `experience.0.start` and looked up by `EditableText`, which knows its own path — so every
  template gets this without being edited, and a template added later gets it for free.

- **It never prints.** The marker is editor chrome, drawn only where the field registry is mounted,
  so the read-only preview and the exported PDF are byte-identical to before.

## Capabilities

### New Capabilities

None. Dates belong to `domain-model`; saying so in the editor belongs to `template-editing`.

### Modified Capabilities

- `domain-model`: the résumé's dates have a defined chronological order, and disagreement with it
  is reportable.
- `template-editing`: the editor reports a date that disagrees with it, without refusing it.

## Impact

- **Code.** `libs/core`: a `resume-dates` module and its tests. `libs/resume-templates`: an issues
  context, a lookup in `EditableText`, and the marker's styles. `apps/web`: the provider mounted
  beside `FieldRegistryProvider` in `TemplateEditor`.
- **Ports and adapters.** None. Nothing is stored, fetched or sent.
- **Cost.** **Zero LLM spend.** Comparing two dates is arithmetic; nothing here calls a model, and
  deliberately — a check the product can make itself must not become a billable request.
- **PII.** Employment dates are personal data and this adds no new place they are held: the check
  is computed in the browser from the résumé already on screen, produces paths and an enum, and is
  never stored, never sent, and never recorded in telemetry. No date reaches a span attribute.

## Non-goals

- **Refusing or auto-correcting.** A candidate may have a genuine overlap, a career break, or a
  deliberate ordering; the product says what it noticed and leaves the decision with them. The
  never-invent rule applies to dates too — silently reordering somebody's history is inventing one.
- **Reordering the entries for them.** Offered later, perhaps; it is a different thing from noticing.
- **Validating the date FORMAT.** `date-format` is the writer's rule and the placeholders already
  teach it; rejecting `Jan 2022` as text would make the editor refuse a résumé the reference
  document is written in.
- **Gaps between roles.** A real thing a recruiter reads, and not an error — flagging every career
  break as a problem would be the product moralising about a life.
- **Custom sections.** Their dates are a free-text `detail` line with no start and end to compare,
  so there is nothing to order. They are named here so their absence reads as a fact rather than an
  oversight.
