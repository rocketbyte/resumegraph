import { SITE_URL } from './content.js';
import { shotPath } from './shots.js';
import { PAGE_PATHS, type PageKey } from './locale.js';

/** The product screens each page shows, so image search can find them. */
const PAGE_SHOTS: Partial<Record<PageKey, readonly string[]>> = {
  home: ['board', 'reminders', 'calendar', 'resume', 'letter', 'assessments'],
  jobTracker: ['board'],
  jobCalendar: ['calendar'],
  skillsAssessments: ['assessments'],
};

/**
 * The sitemap, from the route table.
 *
 * It was a hand-kept file, and a hand-kept list of URLs is how a page ships
 * without an entry — or an entry outlives its page. Generated from
 * `PAGE_PATHS`, every page the site routes is listed with its language pair,
 * and nothing else is.
 */
export function renderSitemap(): string {
  const abs = (path: string) => new URL(path, SITE_URL).toString();
  const urls = (Object.keys(PAGE_PATHS) as PageKey[]).flatMap((key) => {
    const { en, es } = PAGE_PATHS[key];
    const alternates = [
      `<xhtml:link rel="alternate" hreflang="en" href="${abs(en)}" />`,
      `<xhtml:link rel="alternate" hreflang="es" href="${abs(es)}" />`,
      `<xhtml:link rel="alternate" hreflang="x-default" href="${abs(en)}" />`,
    ].join('\n    ');
    const shots = PAGE_SHOTS[key] ?? [];
    return (['en', 'es'] as const).map((lang) => {
      const images = shots.map(
        (name) => `
    <image:image><image:loc>${abs(shotPath(name, lang))}</image:loc></image:image>`,
      );
      return `  <url>
    <loc>${abs(PAGE_PATHS[key][lang])}</loc>
    ${alternates}${images.join('')}
  </url>`;
    });
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.join('\n')}
</urlset>
`;
}

/** The slice of `@resumegraph/core` the summary counts from. */
export interface SummaryCatalog {
  TEMPLATES: Record<string, unknown>;
  TRANSLATION_LANGUAGES: readonly unknown[];
}

/**
 * `/llms.txt`: what the product is, for AI answer engines, in plain words.
 *
 * Only what the product does — and what it will not do — so an engine that
 * quotes it quotes something true. Counts come from the catalog; prices are
 * left to the page, which renders them from the catalog on every build.
 */
export function renderLlmsTxt(catalog: SummaryCatalog): string {
  const templates = Object.keys(catalog.TEMPLATES).length;
  const languages = catalog.TRANSLATION_LANGUAGES.length;
  const abs = (path: string) => new URL(path, SITE_URL).toString();
  return `# Resume Graph

> Resume Graph tailors a resume to a specific job description. It reads the posting the way a hiring team does, asks the candidate a few short questions about the work behind their bullets, and writes a resume matched to that role in an ATS-safe template. In English and Spanish.

## What it does

- Splits a pasted job description into the requirements a screener checks, and marks each as covered, partly covered or missing from the candidate's resume.
- Asks one plain question per requirement the resume does not already evidence, and none for the ones it does.
- Writes the matched resume only from the candidate's resume and their answers. It does not invent experience, employers, dates or figures; requirements it cannot evidence are reported to the candidate, not filled in.
- Reports what changed and what is still worth strengthening.
- Keeps a career profile: the first matched resume starts it, and the candidate chooses which later answers and older resumes to add. Adding a resume merges it without inventing anything.
- Writes a cover letter from the matched resume and the same answers.
- Tracks every application on a free board, with interview rounds, a calendar, reminders and CSV export.
- Offers skills assessments on the skills in the candidate's profile; a score stays private unless the candidate shares it.
- Translates a finished resume into ${languages} languages.
- Offers ${templates} resume templates, each declaring the format guarantees that make it readable by applicant tracking systems.

## What it does not do

- It does not promise interviews, offers or any hiring outcome.
- It does not use a candidate's resume or answers to train a model, and does not sell or share them.

## Pages

- [Home](${abs(PAGE_PATHS.home.en)}): how it works, the templates, pricing and FAQ
- [Resume examples](${abs(PAGE_PATHS.examples.en)}): one invented example per template, by job
- [Blog](${abs(PAGE_PATHS.blog.en)}): the rules it writes to, with sources
- [Job application tracker](${abs(PAGE_PATHS.jobTracker.en)}): a free board for every application, interview rounds with meeting links, reminders, insights and CSV export
- [Job search calendar](${abs(PAGE_PATHS.jobCalendar.en)}): every interview round, deadline and reminder on one free calendar, across time zones
- [Skills assessments](${abs(PAGE_PATHS.skillsAssessments.en)}): practice tests on the skills in a candidate's profile, with scores that stay private unless shared
- [Cover letter guide](${abs(PAGE_PATHS.coverLetterGuide.en)}): how to write one, three shapes, openings by career and full examples
- [Back to Work Program](${abs(PAGE_PATHS.backToWork.en)}): free access for people out of work and in a difficult situation
- [Pricing](${abs('/#pricing')}): plans and credits; the free plan needs no card
- [Privacy](${abs(PAGE_PATHS.privacy.en)})
- [Spanish site](${abs(PAGE_PATHS.home.es)})
`;
}
