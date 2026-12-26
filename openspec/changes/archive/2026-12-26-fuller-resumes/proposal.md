## Why

After `recruiter-ready-resumes` (#181) the tailored resume is better than the old product's on most measures and worse on two: it keeps 92.9% of the stated figures (94.2% before), and its summary proves the must-haves less often (93% against 97%). The saved resumes show why:

- **Room is left unused.** A role with space for five bullets got three, one with space for two got one, while lines with figures were left out.
- **The summary skips a must-have the candidate has.** Excel is required and listed under skills, and the summary does not name it.

The prompt already asks for both. Whether a draft did it can be counted, so code can check.

## What Changes

- A first draft that leaves room in a role while figures of the resume are missing, or whose summary names fewer than two proven must-haves, is sent back once with what to add.
- An honest draft is kept when the second one is worse or fails, as for the other requests of this kind.

## Non-goals

- No higher bullet limits, and no filling up to a number: a line is added only for its figure or for a requirement it proves.
- No target for bullet length. The old product was longer partly by padding.
- No change to any gate.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tailoring-pipeline`: a thin first draft is asked for once more.

## Impact

- **Code**: `libs/core` (one pure function), `libs/agents` (writer node, one correction). No port, adapter, endpoint or dependency.
- **Personal data**: none new. The correction names positions and requirement ids, never the resume's text.
- **Cost**: a second call on the same model for the drafts it applies to. Paid benchmark runs need the owner's approval first.
