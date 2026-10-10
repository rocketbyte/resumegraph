# marketing-copy-seo

## Why

The landing page explains the product accurately but often describes the mechanism where the
reader is looking for their outcome: "Built for professionals", "A good resume can still get
missed", "Everything else you need to apply". A visitor in the middle of a job search decides in
seconds whether this is for them; headings that name their situation and their payoff keep them
reading.

An SEO audit of the 65 built pages found the fundamentals in place (canonical, hreflang,
social tags, one H1, structured data, sitemap) and three gaps, all on the home page:

- The hero walkthrough (#118) has no `VideoObject` structured data, so it cannot appear as a
  video result.
- The walkthrough starts downloading at once, competing with the first paint on phones; Core Web
  Vitals are a ranking signal.
- Each template card's `<h3>` holds the template name and its "ATS-safe" badge with no separator,
  so the heading reads "HarvardATS-safe" — seventeen malformed headings on the page.

## What Changes

- **Copy (English and Spanish, written natively):** hero eyebrow and subheading; the
  problem heading and lead; the How it works, Who it helps, Proof, Included and Pricing
  headings; the proof body; the closing line; one new FAQ entry ("Will recruiters be able to tell
  it was written with AI?"). Keywords ("resume", "tailored resume", "AI") are used where they read
  naturally. The H1, the steps, the calls to action and the facts are unchanged.
- **VideoObject** joins the English home page's structured data, built from the same constants as
  the player (poster, file, duration).
- **The walkthrough starts after the page has loaded**, not as soon as the script runs.
- **Template card headings hold only the name**; the badge sits beside the heading, not in it.

- **The Spanish page carries the walkthrough too**, in place of the markup demo, with Spanish
  labels that say the video is in English. Its `VideoObject` declares the narration's language
  (`en`), not the page's.

- **The docked player never covers the footer:** once the footer scrolls into view, the player
  rides up with it.

- **Plain, natural copy:** no em dashes in the page's prose (the sample resumes keep theirs),
  standard terms kept (ATS-safe, ATS-friendly, match report, matched resumes, credits); the
  eyebrow is "Built for professionals"; the footer line is "A resume matched to every job you
  apply for."
- **Plus Jakarta Sans** replaces Inter, self-hosted, the same family the app uses.
- **"Recommended", not "Most popular":** the featured plan is our recommendation; no usage data
  backs a popularity claim.
- **The walkthrough docks only after the visitor scrolls past it**, so on a phone it is seen in
  place first; the phone's corner player is 46% of the width.

## Non-goals

- No new section, no removed section, no new claim the product does not support.
- No figure that is not measured (a proposed "half the questions" line was dropped).
- No change to titles, descriptions or URLs, which already rank on the intended terms.

## Impact

- `apps/marketing`: `index.html`, `es/index.html`, every page's script (playback timing; hash
  updated in `firebase.json`), `src/content.ts`, `src/content.es.ts`, `src/render.ts`,
  `src/site.css`, `src/render.spec.ts`, `vite.config.mts` (structured data).
- Modifies `marketing-site` ("The page is statically rendered and crawlable"; "A public commercial
  page explains and sells the product", which #118 last revised).
- **Cost / PII:** none. Zero LLM spend; no personal data.
