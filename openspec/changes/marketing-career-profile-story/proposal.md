# marketing-career-profile-story

## Why

**The problem section did not connect to the demo.** It listed three real problems — the posting's
own words, best work left implied, formats parsers drop — but never said the hero had just shown
each one being fixed. A reader met three observations instead of "that is what I just watched it
do". Its first example was also a software one ("data pipelines" / "ETL") on a page whose story is
an accountant's.

**The product's longest-lasting value was nowhere on the page.** The first match creates a career
profile; later answers can be kept on it; older resumes merge into it without anything invented;
the next application starts from it. That is the answer to "I have to rewrite my resume for every
job", and it is on the free plan.

## What Changes

- **Problem section** (`renderProblem`): each problem carries a "Fixed in: …" tag in the demo's
  step names (Gaps · Answer + Rewrite · Matched); the second shows the demo's own before-and-after
  bullet; the first example is now accounting ("month-end reporting" / "month-end close"). A bridge
  line closes it: "Doing this by hand takes hours, for every posting. Three steps do it in about ten
  minutes →", linking to the steps.
- **New band, "Write your career once. Match it to every job." / "Escribe tu trayectoria una
  vez. Adáptala a cada oferta."** after the proof and before the templates: a decorative career
  profile (roles from different sources, "Next application → Start from your career profile")
  beside three points — it builds itself; you pick what stays; on the free plan, and yours.
- **Claims are bounded by the product.** Not "free forever": inactive accounts are due to expire
  (`inactive-account-expiry`, #97), so the copy says "kept until you delete it", the privacy
  policy's words. Answers are "offered" and chosen, as the app does, not kept silently.

- **Search and measurement pass.**
  - Title and description use the query people type: "Tailor your resume to every job
    description"; the problem lede and step 1 say "job description"; `DESCRIPTION` leads with it.
  - Structured data gains a `featureList`, its language count read from `TRANSLATION_LANGUAGES`.
  - Template papers emit their section names as text, not `h4` — the gallery was adding 16
    "Experience"/"Skills" headings to the outline.
  - Every generic app link carries `?from=nav|hero|closing|footer`; pricing (`?plan=`) and gallery
    (`?template=`) links already name their origin. Counted from the app host's request logs for
    now; attributing sign-ups needs the app to keep the parameter, a separate change.
  - The social cards (`og-en.png`, `og-es.png`) carry the current headline and the demo's match.
  - Spanish pricing heading says "postulación", as the rest of the page does.
- **Internal links.** A crawl of the built site found no broken links, anchors, canonicals,
  alternates or sitemap entries, but every article linked only back to the index and the home
  page reached one article of seven. Each article now ends with two related articles (by topic,
  `related` in `ARTICLES`) and a link to the home page's steps; each problem links to its guide
  (keywords · quantified bullets · ATS format); the affiliate page's `/es/#precios` loses its
  trailing slash (a redirect under `trailingSlash: false`). Citations stay `nofollow`: several are
  competitors. The language toggle's `?lang=` stays: the page script reads it, and every page's
  canonical names the clean URL.

## Capabilities

### Modified Capabilities

- `marketing-site`: the problem section points at the demo; the page explains the career profile.

## Impact

- `apps/marketing`: `content.ts`, `content.es.ts`, `locale.ts` (`problem[].fix/example`,
  `problemFix`, `careerProfile`), `render.ts` (`renderProblem`, `renderCareerProfile`),
  `vite.config.mts`, both `index.html`, `site.css`, `render.spec.ts`.
- Depends on `marketing-also-included` (#103), whose requirement text this delta extends.
- No adapter, port or endpoint. **Zero LLM spend. No PII**: every name and line is invented.
