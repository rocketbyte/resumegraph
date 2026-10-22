## 1. Content: four candidates, two languages (apps/marketing)

- [ ] 1.1 In `apps/marketing/src/content.ts`, add the gallery section heading, lede, and the `Select Template` action label. The lede must name the panels as template previews so no candidate reads as a customer.
- [ ] 1.2 In `apps/marketing/src/content.ts`, add `TEMPLATE_PREVIEW: Record<TemplateId, PreviewCandidate>` — four invented people in four different careers, each with name, title, summary, two dated roles with bullets, and a skills line. Keep each within the per-panel share of the 6 KB budget.
- [ ] 1.3 In `apps/marketing/src/content.es.ts`, add the Spanish heading, lede, action label, and four Spanish candidates. Spanish is a translation of the section, not of the people — the candidates may differ, but the count and keys must match.
- [ ] 1.4 Verify no candidate name collides with a real public figure and none is presented as a customer or endorsement.

## 2. Renderer (apps/marketing)

- [ ] 2.1 In `apps/marketing/src/render.ts`, add `renderTemplateGallery(copy, appUrl)` to the illustrations section, iterating `Object.keys(TEMPLATES)` from `libs/core` so the catalog is the source of truth.
- [ ] 2.2 Emit one panel per template: the template's `name`, a preview built from the candidate content, and a `Select Template` link to `${appUrl}?template=<id>`. The link is present for every panel unconditionally — never injected by a hover state.
- [ ] 2.3 Give each panel markup that echoes that template's signature — Harvard's centred name block and rule-underlined headings, Executive's coloured band and monogram, Meridian's crown band over two columns, Cobalt's crest beside a serif name. Add a review note that these are interpretations and go stale if a template is redesigned.
- [ ] 2.4 In `apps/marketing/vite.config.mts`, replace a new `<!--TEMPLATE_GALLERY-->` marker, following the existing marker replacements.
- [ ] 2.5 In `apps/marketing/index.html` and `apps/marketing/es/index.html`, add the section and its marker below the hero and after the problem section (design decision 5).

## 3. Styles (apps/marketing)

- [ ] 3.1 In `apps/marketing/src/site.css`, add the scroller: `overflow-x: auto`, `scroll-snap-type: x proximity`, `scroll-behavior: smooth`, `overscroll-behavior-x: contain`. Existing tokens only.
- [ ] 3.2 Give panels a fixed aspect ratio and the scroller a fixed height so the gallery occupies its final size from first paint.
- [ ] 3.3 Add the hover treatment — blur and dim the preview, raise the action — inside `@media (hover: hover) and (pointer: fine)` only.
- [ ] 3.4 Style the non-hover rendering: action visible, preview unobscured. This is the default, not the fallback.
- [ ] 3.5 Ensure the action's focus indicator is the site's existing visible style and is not suppressed inside the scroller.
- [ ] 3.6 Resolve the open question on panel width: if four panels fit a wide desktop without overflowing, widen them so the fourth is deliberately clipped and the row reads as scrollable.

## 4. Tests (apps/marketing)

- [ ] 4.1 In `apps/marketing/src/render.spec.ts`, assert catalog binding both ways — every `TEMPLATES` id has a panel, every panel has a catalog id — in both locales.
- [ ] 4.2 Assert every panel's action links the configured app origin with a `template` value accepted by `TemplateIdSchema`.
- [ ] 4.3 Assert each panel contains a name, a summary, a dated role, and skills — a filled resume, not an empty frame.
- [ ] 4.4 Assert the hover treatment is confined to a hover media query, and that the action markup exists independently of it.
- [ ] 4.5 Assert the existing one-script-per-page guarantee still holds, script bodies stay byte-identical, and no inline `style`/`<style>`/`<img>` was introduced.
- [ ] 4.6 Assert the home page's structured data contains no entity describing a preview candidate.
- [ ] 4.7 Assert the ≤ 6 KB gzipped gallery budget against the built home page in both locales, failing with locale and measured size.

## 5. Verification and close-out

- [ ] 5.1 Run `pnpm nx run-many -t build test lint typecheck --projects=marketing` and `pnpm nx format:check`; all green.
- [ ] 5.2 Check at a narrow viewport that the page body does not scroll horizontally and that vertical page scrolling is not trapped by the gallery.
- [ ] 5.3 Tab through the gallery: every action reachable, focus visible, panels scrolled into view.
- [ ] 5.4 Confirm the hero heading is still the LCP element and that the gallery causes no layout shift.
- [ ] 5.5 Confirm every `Select Template` link opens the app on the intended template.
- [ ] 5.6 Run `openspec validate marketing-template-gallery --strict` and confirm it passes.
