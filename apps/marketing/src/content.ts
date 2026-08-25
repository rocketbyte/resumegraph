/**
 * The page's prose, in one place.
 *
 * The FAQ is rendered twice — as `<details>` markup a visitor reads, and as
 * `FAQPage` structured data a search engine reads. Authoring it once is what
 * keeps a rich result from quoting an answer the page no longer gives.
 *
 * Copy discipline, same as the in-app plan card: every claim here must be
 * something the product actually does. A product whose whole promise is that it
 * never invents experience cannot have a landing page that invents features,
 * customers, or numbers.
 */

export const SITE_URL = 'https://resumegraph.io/';
export const PRODUCT_NAME = 'Resume Graph';

export const TAGLINE =
  'Tailor your resume to the job — without inventing experience.';

export const DESCRIPTION =
  'Resume Graph rewrites your resume for one specific job posting using only ' +
  'what your resume already says and what you confirm in a short interview. ' +
  'Anything it cannot ground, it reports instead of writing in.';

export interface FaqEntry {
  q: string;
  a: string;
}

/**
 * The FAQ, as a function of the free plan's allowance.
 *
 * A FUNCTION rather than a constant, and the number passed in rather than
 * imported. `vite.config.mts` reaches this module at config-load time — Nx
 * loads that config to compute the project graph, before any project is built —
 * so a module-scope `import { planLimit } from '@cvgs/core'` here resolves to
 * the package's `dist` entry, which does not exist on a clean checkout. It made
 * the whole graph fail to load, and with it every job in CI.
 *
 * `render.ts` states the same rule for the pricing renderers and takes the
 * catalog as an argument. This is that rule, applied to the one value the copy
 * needs. The number is still DERIVED from the catalog — the caller reads it
 * from the catalog it was handed — so the answer cannot drift from the limit
 * the meter enforces.
 */
export function faqEntries(freeLimit: number): FaqEntry[] {
  return [
    {
      q: 'Will it invent experience I don’t have?',
      a: 'No — that is the whole point. The rewrite may draw on exactly two sources: what your source resume already states, and what you confirmed when it interviewed you about the gaps. A requirement it cannot honestly cover is listed as still missing, visible to you and absent from the document.',
    },
    {
      q: 'How long does one tailored resume take?',
      a: 'About ten minutes. Most of that is you answering the interview questions in your own words — the analysis and the rewrite take under two minutes together.',
    },
    {
      q: 'Is the output ATS-safe?',
      a: 'Yes. Single column, no tables or graphics, standard section order, YYYY-MM dates, and the keyword surface forms taken from the posting itself. You can copy it out as plain text that survives any parser.',
    },
    {
      q: 'What happens to my resume and my answers?',
      a: 'They are stored privately against your account and used only to produce your own tailored resumes and cover letters. They are never shared, never sold, and never used to train a model.',
    },
    {
      q: 'Do I need a credit card to start?',
      a: `No. The free plan gives you ${freeLimit === 1 ? 'one tailored resume' : `${freeLimit} tailored resumes`} a month with no card and no trial countdown.`,
    },
    {
      q: 'Can it write the cover letter too?',
      a: 'Yes — generated from a finished tailored resume and grounded in the same confirmed answers, so the letter and the resume tell one consistent story.',
    },
  ];
}

/** The three-step explanation, rendered as the "how it works" rail. */
export const STEPS = [
  {
    title: 'Drop in the posting and your resume',
    body: 'Upload a PDF, or reuse a resume you already tailored here. The posting is broken into the individual requirements a recruiter actually screens on.',
  },
  {
    title: 'Answer a few pointed questions',
    body: 'Where your resume falls short of a requirement, you are asked about it — one question at a time, in plain language. Your answers are the only new material the rewrite is allowed to use.',
  },
  {
    title: 'Get an ATS-ready resume and the receipts',
    body: 'A clean, single-column document written to 2026 recruiter conventions — plus a list of exactly what changed and what still is not covered.',
  },
];

/**
 * The before/after shown in the hero. Deliberately mundane bullets: the point
 * is the shift from duty to measured outcome, which is what a recruiter scans
 * for — not a flashy rewrite.
 */
export const TRANSFORM = {
  before: [
    'Responsible for the payments team',
    'Worked on improving system reliability',
    'Helped migrate services to the cloud',
    'Involved in hiring and mentoring',
  ],
  after: [
    'Led a 6-engineer payments team through a 3× volume increase',
    'Cut p99 checkout latency 840ms → 210ms; uptime 99.2% → 99.95%',
    'Migrated 14 services to containerised deploys, halving release time',
    'Hired 4 engineers and mentored 2 to senior in 18 months',
  ],
};
