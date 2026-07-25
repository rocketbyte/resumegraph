# Tasks: web-stitch-redesign

## 1. Design tokens (`design-system`, MODIFIED)

- [x] 1.1 Retune `apps/web/src/ui/tokens.css` to the Stitch palette: accent `#4441c4`, accent-alt
      `#5d5cde`, the four-step surface-container ramp, `outline`/`outline-variant` borders,
      `on-surface`/`on-surface-variant` text.
- [x] 1.2 Add the new token roles: `--color-accent-alt`, `--color-surface-3`, `--color-surface-4`,
      `--gradient-ai`, `--font-display`, the `label-caps` type role, and re-base `--space-*` to the
      4/8/16/24/40/64 rhythm.
- [x] 1.3 Provide dark overrides for every added token; verify AA contrast for text and interactive
      states in both themes.
- [x] 1.4 Declare the display/body font stacks with system fallbacks (no render-blocking CDN).

## 2. Primitives (`design-system`, MODIFIED)

- [x] 2.1 Add `Icon.tsx` — inline SVG set covering only the glyphs the design uses.
- [x] 2.2 Add `ChatBubble` (author exposed as text, not by alignment/color alone).
- [x] 2.3 Add `Stepper` — icon rail with distinct complete / current / pending states.
- [x] 2.4 Add `ScoreRing`, `GlassPanel`, and `SegmentedControl`.
- [x] 2.5 Export the additions from `ui/index.ts`; extend `primitives.spec.tsx` for the new
      primitives' keyboard and assistive-tech behavior.

## 3. Job summary on the run response (`runs-api`, MODIFIED)

- [x] 3.1 `libs/core`: add `JobSummarySchema` and the optional `job` field on
      `CreateRunResponseSchema`; add the pure `summarizeJob(jobSpec)` projection (dedupe keywords,
      cap at 8).
- [x] 3.2 `apps/api/src/routes/runs.ts`: serialize `job: summarizeJob(job_spec)` on the `POST /runs`
      response — projection only, no pipeline or prompt change.
- [x] 3.3 Test: the response carries the summary; the analyze segment's calls, prompts, and output
      schemas are byte-identical to before (cost-neutrality guard).

## 4. Chat interview (`tailoring-ux`, MODIFIED)

- [x] 4.1 `useRun`: promote collected answers from a ref to state; expose the ordered
      `answeredPairs` and the `job` summary. Submit path unchanged — one batch, same endpoint.
- [x] 4.2 Rewrite `InterviewPanel` as a transcript: answered pairs, then the live coach message,
      then the composer. Every coach message labelled `Question N of M`.
- [x] 4.3 Auto-scroll to the live question; announce position via `aria-live="polite"`.
- [x] 4.4 Add the Target Job panel (from `job`) and the Live Feedback panel (from `match_score`,
      per-requirement `evidence`, static `GUIDE` tips) — omitted entirely when data is absent.
- [x] 4.5 Tests: transcript retains answered pairs; numbering is correct at first/middle/last
      question; exactly one answers request is made for a multi-question run.

## 5. Workspace & review (`tailoring-ux`, MODIFIED)

- [x] 5.1 Replace the text stepper with the icon rail (complete / current / pending).
- [x] 5.2 Rebuild Review as the split layout: document preview + AI Insights (score ring, key
      improvements from `changes`, ungrounded items from `still_missing`).
- [x] 5.3 Restyle `IntakePanel` to the two-column Upload / Target Job design.
- [x] 5.4 Update `TailorWorkspace.spec.tsx` for the new structure.

## 6. Shell & dashboard (`app-shell`, MODIFIED)

- [x] 6.1 Restyle `Sidebar`: brand block, plan line, icon nav rows with a filled active state,
      pinned plan/upgrade block. Omit Templates and Job Tracker (not built).
- [x] 6.2 Restyle `TopBar`: search, primary Create New action, theme toggle, account cluster.
- [x] 6.3 Rebuild Dashboard/Resumes cards to the designed frame with real `RunSummary` data and a
      typographic preview block in place of the unbuildable thumbnail.
- [x] 6.4 Update `AppShell.spec.tsx` / `Resumes.spec.tsx` for the new structure.

## 8. Remaining surfaces (`auth-experience` MODIFIED, `app-shell` MODIFIED)

Added after review: the first pass restyled only the six surfaces the Stitch project covers, which
left the sign-in page — the **only** screen a signed-out visitor can reach — on the old design, so
the redesign appeared not to have been applied at all.

- [x] 8.1 Restyle the signed-out entry: shared brand mark and product name, gradient logo, icon
      value points, accent bloom behind the marketing column, elevated auth card.
- [x] 8.2 Restyle Settings (formerly Preferences) onto the panel grid.
- [x] 8.3 Restyle Cover letters: section lede, glass generate panel, document-page letter
      treatment matching the resume review, card grid for saved letters.
- [x] 8.4 Restyle the saved-resume view to the same split document + insights layout as the live
      review, so a resume looks identical whether just made or reopened.
- [x] 8.5 Rename the workspace root class `.tailor` → `.tailor-ws`: the new workspace had
      collided with a legacy `.tailor` rule still living in `styles.css`.

## 9. Sidebar detail pass (`app-shell`, MODIFIED)

Added after review against the reference menu screenshot.

- [x] 9.1 Brand: rounded accent tile + document glyph beside the "Resume Studio" wordmark in
      display type; drop the plan subtitle (the plan lives in the card at the bottom).
- [x] 9.2 Add the signed-in profile card (avatar + derived name + email). No job title — the
      profile has no such field and inventing one would be a claim about the person.
- [x] 9.3 Group the workspace links under a "Workspace" heading; move Settings to its own
      bottom group.
- [x] 9.4 Real per-row counts from the owner-scoped summary listings, fetched once in the shell.
      A failed lookup omits the count rather than rendering `0`.
- [x] 9.5 Give a counted row an explicit accessible name (`"Documents, 2"`); adjacent inline
      label + count otherwise announce as `"Documents2"`.
- [x] 9.6 Plan card: accent tint, runs-remaining line, consumption bar, full-width Upgrade button.

## 10. Header bar pass (`app-shell`, MODIFIED)

Added after review against the reference header screenshot. The Stitch screens show two header
variants — minimal inside the tailoring flow, full on the listing screens — which the first pass
had flattened into one.

- [x] 10.1 Two top-bar variants keyed off the route: back-link inside a document, search + create
      on the listings.
- [x] 10.2 Move the appearance control into the account menu; the reference bar carries only the
      account cluster.
- [x] 10.3 Circular bordered avatar button, matching the reference's account affordance.
- [x] 10.4 Delete the now-duplicated in-page back links (tailor workspace, saved resume) and the
      duplicated page-level "Create new" on the library.
- [x] 10.5 Notifications bell deliberately NOT added — there is no notifications feature behind
      it, and a dead control is worse than an absent one.

## 11. Border softening (`design-system`, MODIFIED)

- [x] 11.1 Split the border roles explicitly: `--color-border` is decorative separation with no
      contrast floor; `--color-border-strong` bounds controls and has one.
- [x] 11.2 Soften the container hairline (light `#c7c4d6` → `#e4e4ea`, dark `#3a3d4a` → `#2c2f36`)
      and the glass-panel edge to match. The reference's `outline-variant` renders a harder,
      visibly purple line than the design shows.
- [x] 11.3 Soften the control boundary to `#8b8998` (3.43:1) — still above the WCAG 1.4.11 3:1
      floor, so inputs and secondary buttons stay identifiable.
- [x] 11.4 Fix the dark control boundary: `#5a5d6b` measured **2.59:1**, already under 3:1 before
      this pass. Now `#6b6e82` at 3.37:1.
- [x] 11.5 Re-audit every text and control pairing in both themes — 21 checks, 0 failures.

## 12. Documents as the landing section (`app-shell`, MODIFIED)

The reference sidebar has no Dashboard — Documents is the first and landing section.

- [x] 12.1 Remove the Dashboard nav entry; Documents leads the Workspace group.
- [x] 12.2 Route `/` and unknown paths to `/resumes`; delete `routes/Dashboard.tsx`.
- [x] 12.3 Verify nothing the dashboard carried is lost: the create action is in the top bar and
      the sidebar, plan/quota is in the sidebar card and on Settings, and recent work IS the
      Documents list.
- [x] 12.4 Re-home the usage-failure retry onto the Settings plan panel — the applied spec
      requires a recoverable degradation and the dashboard was its only host.

## 13. Fix: two sections highlighted at once (`app-shell`, MODIFIED)

Reported after §12. `NavLink` matches by path prefix, and `/resumes` is a prefix of
`/resumes/new` — so the tailoring flow lit up **Documents** and **Tailor to Job** together.
`end: true` alone would not fix it: Documents must still own `/resumes/:id`, just not
`/resumes/new`.

- [x] 13.1 Replace prefix matching with an explicit `owns(pathname)` predicate per nav item, so
      section ownership has one source of truth.
- [x] 13.2 Documents owns `/resumes` and `/resumes/:id`; Tailor to Job owns `/resumes/new` alone.
- [x] 13.3 Use `Link` + explicit `aria-current="page"` rather than `NavLink`, so the visual
      state and the announced state cannot disagree.
- [x] 13.4 Parametrized test across all five routes asserting exactly one current entry.

## 7. Verification

- [x] 7.1 `pnpm nx run-many -t lint test` green across the workspace.
- [x] 7.2 Confirm `libs/agents` and the LLM-facing schemas in `libs/core` are untouched by this
      change (`git diff --stat` shows no prompt, node, or model-output schema edits).
- [x] 7.3 Visual pass against the Stitch screens in light and dark at desktop width (Upload,
      Interview, Review all confirmed against the reference). **Narrow-viewport render not yet
      confirmed in a live browser** — the responsive rules are in place and follow the existing
      drawer pattern, but the automated resize did not reflow the viewport, so mobile fidelity
      is reviewed-not-observed.
- [x] 7.4 `openspec validate web-stitch-redesign --strict` passes.
- [x] 7.5 Every authenticated section AND the signed-out entry confirmed in a live browser (§8).
- [x] 7.6 Sidebar confirmed against the reference menu screenshot in light and dark (§9).
- [x] 7.7 Both header variants confirmed in a live browser against the reference (§10).
