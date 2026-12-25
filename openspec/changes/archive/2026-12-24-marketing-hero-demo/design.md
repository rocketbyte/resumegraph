# Design — marketing-hero-demo

## The story, in order

| Scene | Step label | What the visitor sees                                                                   |
| ----- | ---------- | --------------------------------------------------------------------------------------- |
| 1     | Posting    | The posting, its screening terms highlighted line by line, "Reading…" bar               |
| 2     | Gaps       | Five requirements, each tagged Strong / Partial / Gap; match score 58%                  |
| 3     | Answer     | One question about the gap (close automation), the answer, "straight into your resume"  |
| 4     | Rewrite    | Two bullets, before (struck through) and after, the posting's terms marked              |
| 5     | Matched    | The resume rendered in the Executive template, rewrites highlighted; 58% → 89%; receipt |

Each scene holds for six seconds, a 30 s loop. Within a scene, rows arrive in sequence so the
eye follows them rather than scanning a finished panel. The story rail fills in step with the
scenes and stays full once a step is done, so a visitor who glances in mid-loop knows where
they are.

The score is the product's own `match_score` / `match_score_after`. The receipt uses the match
report's vocabulary. The last scene is the template gallery's own Executive panel
(`renderTemplatePaper`), enlarged with `zoom`; a test asserts the template is one the catalog
calls ATS-safe, and that the rewritten bullets appear word for word in the finished resume.

## Look

Light, and friendly on purpose: the reader is in the middle of a job search, and the first
screen should feel welcoming and confident. White-to-soft-blue ground, the brand pill and rule,
and a slanted light-blue panel with a faint grid behind the window. A dark band in the style of
the reference was built and rejected for that reason.

## Mechanism

- Scenes share one grid cell (`grid-area: 1 / 1`), so the stage is as tall as its tallest scene
  and nothing shifts between scenes (no CLS).
- One `@keyframes` per role (scene, row, rail fill); timing comes from `animation-delay`
  computed from custom properties set **in the stylesheet** by class and `:nth-child`. There are
  no inline styles, which `style-src 'self'` would refuse.
- The score counts with a registered integer `@property` rendered through a CSS counter. A
  browser without `@property` shows the final number, which is still true.
- Scene 1 is visible at t = 0 without animation, so the hero's first paint is a meaningful frame.
- `prefers-reduced-motion: reduce` removes every animation and shows scene 5 with the rail
  complete. `:hover` and `:focus-within` pause the loop.
- The figure is `role="img"` with an `aria-label` narrating all four scenes. Its text stays in
  the HTML, so a crawler reads it.

## Rejected

- **A video.** It needs `media-src` in the CSP, weighs 1–3 MB against an LCP budget, stops
  matching the app when the app changes, and needs a second recording for Spanish.
- **The 21st.dev heroes as components.** Both depend on a JS runtime (`framer-motion`,
  `three`) and React, which the one-script rule, the CSP and this static site refuse. The split
  layout, the headline rule and the slanted panel are adopted in CSS; the library is not.
- **The real template renderer.** `libs/resume-templates` renders empty resumes server-side and
  `scope:marketing` may not depend on it (`docs/marketing-template-previews.md`).
