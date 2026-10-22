## Context

- **The score.** `scoreAfterTailoring` closes an answered weak requirement unless the writer
  reports it in `still_missing`. That report is free text, and it was matched only against the
  requirement's id (`terraform-iac`) or its full text ("Use Terraform for infrastructure as
  code"). The writer writes "Terraform — answer not tied to a role", which matches neither, so
  every answered requirement closed and every run scored 100.
- **The roles.** Questions offer `roleOptions(grounding)`, and grounding is the career record
  only. A first tailoring or a guest has no record, so they get no roles, and their answers can
  never become bullets.

## Decisions

### 1. Keywords on both sides of the score

A requirement already carries `keywords`: the exact strings an ATS greps for, which the writer is
told to use.

- **Missing:** a `still_missing` entry that names any keyword marks the requirement missing.
- **Closed:** additionally requires that one of its keywords appears, as a whole term, in the
  tailored résumé's text.

The cost is one string scan, and no model call. Both errors now lean towards understating the
score.

Rejected: changing the writer's output schema to report ids. That is a prompt and model-output
change on the most expensive call, and it would still leave "was it actually written?"
unchecked.

### 2. The analyst names the roles

The gap analyst already reads the whole résumé, so it lists the roles with the four fields and
the date format the writer uses (`ExperienceSchema.pick`). An offered role then keys to the entry
the writer writes; where the writer reformats one, placement falls back to the employer as it
already does.

A run's grounding is the record when there is one (unchanged), otherwise the analysed roles.

Rejected: structuring the upload with `profile_structurer`, which is a second, metered model
call; and parsing roles from text, which breaks on real PDFs.

### 3. Libraries for the look

- **Liquid colour:** Paper's `MeshGradient`, a WebGL shader with a tiny React wrapper. Its colours
  come from the brand's blue with violet and cyan. Speed 0 under reduced motion, and a static CSS
  gradient where WebGL is not available.
- **Celebration:** `canvas-confetti`, imported on demand. One small burst when the dial settles
  higher; `disableForReducedMotion`.
- **Synchronising the scanner:** Motion's `useMotionValue` / `useTransform`. One value drives both
  the beam's position and the clip of the lit copy of the text, so they cannot drift apart.

## Risks / Trade-offs

- **Lower scores.** A keyword-less paraphrase of a genuinely worked-in answer now earns nothing.
  That is the honest error to make; the writer is instructed to use the posting's words.
- **A missed or mistaken role.** If the analyst misses one, that role is simply not offered: the
  candidate can still say "a job not listed here". If it invents one, it cannot reach the
  résumé: the writer is told to keep employers exactly as written, and the placement check keys
  against the résumé the writer wrote.
- **GPU.** The canvas is capped at 1280×720 pixels and at most two are drawn at once.
