/**
 * The page's prose, in one place.
 *
 * The FAQ is rendered twice — as `<details>` markup a visitor reads, and as
 * `FAQPage` structured data a search engine reads. Authoring it once is what
 * keeps a rich result from quoting an answer the page no longer gives.
 *
 * POSITIONING. The product is sold as what it is: a recruiter's judgement,
 * applied to one application at a time. It reads the posting the way a hiring
 * team does, asks a few short questions about the work behind the candidate's
 * bullets, and writes the resume to the conventions recruiters and parsers
 * actually screen on. Matching is the headline; building and editing are
 * included underneath it, cheaply, and are not what the page leads with.
 *
 * TONE on the question step. The recruiter is the candidate's ADVANTAGE, never
 * their examiner. "Sit the recruiter interview" reads as an ordeal to be
 * survived — an hour of scrutiny, something to prepare for — and that is enough
 * to lose a visitor who would otherwise have signed up. So the copy leads with
 * how little is being asked: a few plain questions, one at a time, answered in
 * whatever words come out. The word "interview" is the product's internal name
 * for the step and belongs in the code; it is not the page's word for it.
 *
 * The page does NOT sell on what the product refuses to do. "It will not invent
 * your experience" is an engineering guarantee and it stays one — enforced in
 * the pipeline, not pitched in the copy. Said out loud to a candidate it frames
 * the whole category as untrustworthy and puts the product on the defensive in
 * its own headline. What a candidate is buying is a professional in their
 * corner, so that is what is written here.
 *
 * Copy discipline, unchanged: every claim must be something the product
 * actually does, which is why there is no testimonial, no logo wall, no user
 * count and no rating anywhere below.
 */

import type { TemplatePreview } from './gallery/types.js';

export const SITE_URL = 'https://resumegraph.io/';
export const PRODUCT_NAME = 'Resume Graph';

export const TAGLINE =
  'Recruiter-grade resume matching, for every job you apply to.';

export const DESCRIPTION =
  'Resume Graph tailors your resume to a job description. It reads the posting ' +
  'the way a hiring team does, asks you a few ' +
  'quick questions about the work behind your bullets, and writes a resume ' +
  'matched to that role — applying the conventions recruiters and applicant ' +
  'tracking systems screen on in 2026.';

/** What the product does, for the structured data's `featureList`. */
export const FEATURES = (languages: number) => [
  'Tailors your resume to a job description',
  'Reads each requirement and shows what your resume already covers',
  'Asks short questions about the work behind your bullets',
  'ATS-safe resume templates',
  'Cover letters from your matched resume',
  `Translation into ${languages} languages`,
  'A career profile of your whole work history',
  'PDF export',
];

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
      q: 'How is this different from asking a chatbot to rewrite my resume?',
      a: 'A chatbot has only the page you paste in, so it can restate your resume or embellish it, and it has no idea what the role screens on. Resume Graph asks you a few quick questions first — the ones a good recruiter would ask about the work behind a bullet — then writes from your resume plus your answers. That is why the finished document is specific enough to pass a screen and hold up in the conversation that follows.',
    },
    {
      q: 'How long does one matched resume take?',
      a: 'About ten minutes, and most of that is you typing. The analysis and the rewrite take under two minutes together; the rest is a short set of questions you answer in a sentence or two each.',
    },
    {
      q: 'Is the output ATS-safe?',
      a: 'Yes, and by construction. Single column, no tables or graphics, standard section order, YYYY-MM dates, and the keyword surface forms taken from the posting itself. You can copy it out as plain text that survives any parser.',
    },
    {
      q: 'What happens to my resume and my answers?',
      a: 'They are stored privately against your account and used only to produce your own matched resumes and cover letters. They are never shared, never sold, and never used to train a model.',
    },
    {
      q: 'Do I need a credit card to start?',
      a: `No. The free plan gives you ${freeLimit === 1 ? 'one matched resume' : `${freeLimit} matched resumes`} to try, with no card and no trial countdown.`,
    },
    {
      q: 'How many questions will it ask me?',
      a: 'Only as many as it needs: one per requirement your resume does not already cover, and none at all for the ones it covers well. A resume that is already close to the posting is asked almost nothing. There is nothing to prepare and no form to fill in — each question is one plain sentence, answered in your own words.',
    },
    {
      q: 'Can I just build and edit a resume, without matching one?',
      a: 'Yes. Templates, editing and export are included on every plan including the free one, and they cost next to nothing. Matching a resume to a specific posting is what the product is built around, and it is where you will feel the difference.',
    },
    {
      q: 'Can it write the cover letter too?',
      a: 'Yes — written from a finished matched resume and the same answers, so the letter and the resume tell one consistent story about the same role.',
    },
  ];
}

/**
 * The problem, as three beats.
 *
 * One sentence each, and deliberately unequal in length — three cards of
 * identical measure read as a template being filled in rather than as three
 * things somebody noticed.
 */
export const PROBLEM = [
  {
    title: 'Every posting screens on its own words',
    body: 'Say “month-end reporting” where it says “month-end close” and you read as a gap — with the same experience behind you.',
    fix: [1],
    read: 'keywords' as const,
  },
  {
    title: 'Your best work never makes the page',
    body: 'The scope you owned, the numbers you moved. Written once for everyone, all of it stays implied.',
    fix: [2, 3],
    example: true,
    read: 'impact' as const,
  },
  {
    title: 'Parsers drop what they can’t read',
    body: 'Columns, tables, icons. The system loses them quietly, and everything inside them.',
    fix: [4],
    read: 'ats-format' as const,
  },
];

/**
 * The career profile band: why the second application is faster than the
 * first. Every claim here is checked against the product — the first match
 * creates the profile, later answers are OFFERED for it and the candidate
 * decides, adding a resume merges without inventing, and the profile is on the
 * free plan, kept until deleted (the privacy policy's words). Not "forever":
 * inactive accounts are due to expire (`inactive-account-expiry`).
 */
export const CAREER_PROFILE = {
  points: [
    {
      title: 'It builds itself.',
      body: 'Your first matched resume becomes your career profile. Add older resumes and they are merged in — without a line being invented.',
    },
    {
      title: 'You decide what stays.',
      body: 'After each match it offers to keep what you told it about your work — and you pick what stays.',
    },
    {
      title: 'On the free plan, and yours.',
      body: 'Your career profile is included on the free plan and kept until you delete it — which you can do at any time.',
    },
  ],
  mock: {
    title: 'Career profile',
    meta: '3 resumes · 12 answers',
    roles: [
      {
        role: 'Senior Accountant',
        org: 'Lakeshore Brands',
        source: 'From your answers',
      },
      {
        role: 'Staff Accountant',
        org: 'Harlow & Finch LLP',
        source: 'Resume, 2021',
      },
      {
        role: 'Accounting Assistant',
        org: 'Cedar & Main',
        source: 'Resume, 2018',
      },
    ],
    next: 'Next application',
    start: 'Start from your career profile',
  },
};

/* ------------------------------------------------------- illustrations ---- *
 *
 * The content of the three demonstrated features, and of the hero's demo.
 *
 * INVENTED, all of it. This is a public page with no session behind it, and a
 * resume is dense personal data — so nothing here may come from an account.
 * The initials on the document belong to no customer, and none of these lines
 * came out of a run.
 */

/** How well the source resume currently covers one requirement. */
export type Coverage = 'strong' | 'partial' | 'none';

export interface RequirementRow {
  /** As the posting tags it — this is what "must have" means to a screener. */
  kind: 'Must have' | 'Nice to have';
  text: string;
  coverage: Coverage;
}

/**
 * The label each coverage state carries in the illustration — the same three
 * words the match report uses, so the analysis and the report read as one
 * assessment rather than two vocabularies.
 */
export const COVERAGE_LABEL: Record<Coverage, string> = {
  strong: 'Strong',
  partial: 'Partial',
  none: 'Gap',
};

export const REQUIREMENT_MOCK = {
  posting: 'Senior Accountant · Alder Foods',
  rows: [
    {
      kind: 'Must have',
      text: 'Month-end close for a multi-entity group',
      coverage: 'strong',
    },
    {
      kind: 'Must have',
      text: 'NetSuite or a similar ERP',
      coverage: 'partial',
    },
    { kind: 'Must have', text: 'Close automation', coverage: 'none' },
    {
      kind: 'Nice to have',
      text: 'CPA, or working toward it',
      coverage: 'partial',
    },
  ] as RequirementRow[],
};

export const INTERVIEW_MOCK = {
  progress: 'Question 1 of 2',
  question:
    'You mention improving the month-end close. Roughly what changed, and by how much?',
  answerLabel: 'Your answer',
  answer:
    'I automated our bank reconciliations in NetSuite. The close went from 10 days to 6 over two quarters.',
  note: 'That’s all it needs — this goes straight into your resume.',
};

export const AUDIT_MOCK = {
  rows: [
    {
      state: 'ok' as const,
      text: 'Rewrote 3 bullets against <em>“month-end close for a multi-entity group”</em>',
    },
    {
      state: 'ok' as const,
      text: 'Evidenced <em>close automation</em> — from your answers',
    },
    {
      state: 'gap' as const,
      text: 'To strengthen: <em>CPA, or working toward it</em>',
    },
  ],
  foot: 'Reported to you, so you know what to work on next.',
};

/**
 * The hero's demo: one application, start to finish, in four scenes.
 *
 * An accountant, because it is one of the most common careers there is and its
 * wins are countable — days off the close, accounts reconciled. The candidate,
 * the company and every figure are invented, like the mocks above.
 *
 * The posting lines carry `<mark>` around the terms a screener looks for, so
 * they are interpolated rather than escaped — safe for the same reason
 * `AUDIT_MOCK` is: repo-authored constants, never input.
 */
export const HERO_DEMO = {
  label:
    'Example, in five steps: a senior accountant posting is read and its screening terms highlighted; its five requirements are matched against the resume as strong, partial or a gap, a 58% match; one question about close automation is answered — the close went from 10 days to 6; two vague bullets are rewritten into specific ones in the posting’s own terms; and the finished resume is rendered in the Executive template, raising the match to 89%, with four requirements evidenced and one to strengthen.',
  window: 'Resume Graph',
  steps: ['Posting', 'Gaps', 'Answer', 'Rewrite', 'Matched'],
  posting: {
    title: 'Senior Accountant',
    company: 'Alder Foods · Hybrid',
    lines: [
      'Own the <mark>month-end close</mark> for a <mark>multi-entity</mark> group',
      'Prepare <mark>balance-sheet reconciliations</mark> under <mark>US GAAP</mark>',
      'Work daily in <mark>NetSuite</mark>; <mark>CPA</mark> a plus',
      'Lead <mark>close automation</mark> and process improvement',
    ],
    resume: {
      label: 'Your resume',
      file: 'maya-reyes-resume.pdf',
      meta: '3 roles · 7 years',
    },
    status: 'Reading it the way a hiring team does…',
  },
  requirements: {
    title: 'What this role screens on',
    scoreLabel: 'Match',
    rows: [
      {
        kind: 'Must have',
        text: 'Month-end close, multi-entity',
        coverage: 'strong',
      },
      {
        kind: 'Must have',
        text: 'Reconciliations under US GAAP',
        coverage: 'strong',
      },
      {
        kind: 'Must have',
        text: 'NetSuite or a similar ERP',
        coverage: 'partial',
      },
      {
        kind: 'Must have',
        text: 'Close automation',
        coverage: 'none',
      },
      {
        kind: 'Nice to have',
        text: 'CPA, or working toward it',
        coverage: 'partial',
      },
    ] as RequirementRow[],
  },
  question: {
    progress: 'Question 1 of 2',
    next: 'Next question',
    text: 'Your resume says you “improved the close.” What changed, and by how much?',
    answerLabel: 'Your answer',
    answer:
      'I automated our bank reconciliations in NetSuite. The close went from 10 days to 6.',
    note: 'That’s all it needs — it goes straight into your resume.',
  },
  rewrite: {
    title: 'Your bullets, rewritten for this role',
    before: 'Before',
    after: 'After',
    fresh: 'from your answer',
    pairs: [
      {
        before: 'Responsible for month-end close and reconciliations.',
        after:
          'Cut the <mark>month-end close</mark> from 10 days to 6 by <mark>automating bank reconciliations</mark> in <mark>NetSuite</mark>',
      },
      {
        before: 'Helped with the annual audit.',
        after:
          'Prepared audit schedules for <mark>3 entities</mark> under <mark>US GAAP</mark>; closed FY2025 with no material adjustments',
      },
    ],
  },
  result: {
    template: 'Executive template · ATS-safe',
    actions: ['PDF', 'Cover letter', 'Translate'],
    scoreLabel: 'Match to this posting',
    receipt: '4 of 5 requirements evidenced · 1 to strengthen',
    /*
     * The finished document, drawn by the gallery's own Executive panel. Its
     * first two bullets are the rewrites above, word for word.
     */
    resume: {
      name: 'Maya Reyes',
      role: 'Senior Accountant · Chicago, IL',
      contact: 'maya.reyes@example.com · (312) 555-0192',
      links: [],
      summary: 'Seven years in multi-entity close, reconciliation and audit.',
      experience: [
        {
          title: 'Senior Accountant',
          org: 'Lakeshore Brands',
          dates: '2021-04 — Present',
          bullets: [
            'Cut the month-end close from 10 days to 6 by automating bank reconciliations in NetSuite',
            'Prepared audit schedules for 3 entities under US GAAP; closed FY2025 with no material adjustments',
            'Reconciled 40+ balance-sheet accounts monthly across 3 entities',
          ],
        },
        {
          title: 'Staff Accountant',
          org: 'Harlow & Finch LLP',
          dates: '2018-06 — 2021-03',
          bullets: [
            'Prepared journal entries and accruals for 12 audit clients',
            'Built the aging report in Power Query; review time down by half',
          ],
        },
      ],
      education: [
        {
          degree: 'B.S. Accounting',
          school: 'University of Illinois Chicago',
          dates: '2014 — 2018',
        },
      ],
      skills: [
        { group: 'ERP', items: 'NetSuite, SAP B1' },
        { group: 'Reporting', items: 'US GAAP, consolidations' },
      ],
      certifications: ['CPA exam: FAR and AUD passed'],
      custom: [],
    } as TemplatePreview,
  },
};

/**
 * The demo's match, before and after. Numbers, so they are not copy: both
 * locales show the same run.
 */
export const HERO_DEMO_SCORE = { before: 58, after: 89 };

/** The template the demo's last scene renders — one the catalog calls ATS-safe. */
export const HERO_DEMO_TEMPLATE = 'executive';

/**
 * The spine of the page: three steps, each one shown.
 *
 * This used to be three separate bands — a four-card capability grid, a
 * three-card "how it works" rail, and these three demonstrated features — and
 * between them they said the same thing three times in ten cards. A reader does
 * not experience that as thoroughness; they experience it as a page that will
 * not get to the point, and they leave in the middle of it.
 *
 * So the three ARE the steps now. One idea per block, one illustration, one or
 * two sentences. The `time` is the honest reassurance the old steps rail was
 * carrying and the only part of it worth keeping.
 */
export const SHOWCASE = [
  {
    figure: 'requirements' as const,
    step: '01',
    time: 'A few seconds',
    title: 'Paste the job description.',
    body: 'It comes back as the list of requirements you are actually scored on — each one matched against the resume you already have.',
    label:
      'Example: a senior accountant posting split into four requirements, each tagged must-have or nice-to-have and matched against the resume as strong, partial, or a gap',
  },
  {
    figure: 'interview' as const,
    step: '02',
    time: 'Five minutes',
    title: 'Answer a couple of questions.',
    body: 'Only where the posting wants something your resume does not already show. Plain language, your own words, nothing to prepare.',
    label:
      'Example: a short question about improving the month-end close, answered by the candidate with a concrete result: from 10 days to 6',
  },
  {
    figure: 'audit' as const,
    step: '03',
    time: 'Under two minutes',
    title: 'Get the resume, and the receipts.',
    body: 'A clean single-column document written to 2026 recruiter conventions — plus what changed, and what is still worth strengthening.',
    label:
      'Example match report: two requirements evidenced by the rewrite, one flagged as still worth strengthening',
  },
];

/**
 * What comes after the match: the letter, another language, and the file.
 *
 * Below the fold on purpose. The hero sells one thing; this is for a reader
 * who has bought it and wants to know what else is there. The letter's line is
 * the same accountant's, so the section reads as the next page of that story.
 */
export const INCLUDED = {
  letter: {
    title: 'A cover letter that tells the same story.',
    body: 'Written from your matched resume and the same answers, so the letter and the resume agree about the role.',
    greeting: 'Dear hiring team,',
    line: 'At Lakeshore Brands I cut the month-end close from 10 days to 6 by automating our bank reconciliations…',
  },
  translate: {
    title: 'The same resume, in another language.',
    body: (languages: number) =>
      `Translate a finished resume into any of ${languages} languages. Switching back to the original costs nothing until you edit it.`,
  },
  export: {
    title: 'Edit it, pick a template, download the PDF.',
    body: 'Change any line yourself, move between ATS-safe templates, and export a PDF — on every plan, the free one included.',
    file: 'maya-reyes.pdf',
    action: 'Download',
  },
};

/** The footer's link columns. */
/**
 * The footer's link columns.
 *
 * Anchors are ROOT-relative (`/#how`, not `#how`). The footer is shared with
 * `/privacy` and `/terms`, and a bare fragment there points at an id that page
 * does not have — the link silently does nothing. `/#how` navigates home and
 * scrolls, and on the home page it is still a same-document jump.
 */
export const FOOTER_COLUMNS = [
  {
    title: 'Product',
    links: [
      { text: 'Why match', href: '/#problem' },
      { text: 'How it works', href: '/#how' },
      { text: 'Pricing', href: '/#pricing' },
      { text: 'FAQ', href: '/#faq' },
      { text: 'Resume examples', href: '/resume-examples' },
      { text: 'Blog', href: '/blog' },
    ],
  },
  {
    title: 'Get started',
    links: [
      { text: 'Open the app', href: '%APP_URL%?from=footer' },
      { text: 'Match a resume free', href: '%APP_URL%?from=footer' },
      { text: 'Affiliates', href: '/affiliates' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { text: 'Privacy', href: '/privacy' },
      { text: 'Terms', href: '/terms' },
    ],
  },
];

/* ------------------------------------------------- template gallery ------ */

/*
 * The gallery's candidates live in `gallery/`, one file per language; the
 * type is re-exported here for the modules that already import it from here.
 */
export type { TemplatePreview };
export { PREVIEWS_EN as TEMPLATE_PREVIEW } from './gallery/previews.en.js';

/* ----------------------------------------------------------- proof ------- */

/**
 * The honesty band.
 *
 * Three claims that are the product's actual differentiators and that a
 * competitor cannot copy by writing better adjectives: the rewrite is grounded
 * only in what the candidate already had or confirmed, the gaps are reported
 * rather than filled, and the rules it writes to are published with their
 * reasoning and their sources.
 *
 * This is what stands where a testimonial normally would. There are no
 * customers to quote yet, and inventing them would be a lie on a page whose
 * promise is that it will not invent a candidate's experience.
 */
/**
 * Resume Graph beside the two things a candidate would otherwise do. One fact
 * per cell, each true of the product today — the comparison the leaders make
 * against Word and Canva, made against the real alternatives instead.
 */
export const COMPARISON = {
  caption: 'How it compares',
  cols: ['Resume Graph', 'A chatbot', 'By hand'],
  rows: [
    [
      'Reads every requirement in the posting',
      'Yes, one by one',
      'If you ask it to',
      'You do, for each posting',
    ],
    [
      'Asks about the work behind your bullets',
      'Only where it is needed',
      'No',
      'No one to ask',
    ],
    [
      'Adds experience you do not have',
      'Never — every line traces to you',
      'It can',
      'No',
    ],
    [
      'A layout screening systems can read',
      'Every template, ATS-safe',
      'Plain text only',
      'Depends on your file',
    ],
    [
      'Tells you what is still missing',
      'Yes, in the match report',
      'No',
      'Only if you check',
    ],
    ['Time per application', 'About ten minutes', 'Varies', 'Hours'],
    [
      'Keeps your career in one place',
      'Career profile, on the free plan',
      'No',
      'Your own files',
    ],
  ],
};

export const PROOF = [
  {
    title: 'It asks instead of inventing',
    body: 'A chatbot fills the gap with something plausible. This asks you a couple of questions and writes only what you confirmed — nothing inferred, rounded up, or filled in to make a requirement look met.',
  },
  {
    title: 'It tells you what it could not prove',
    body: 'Where the posting asks for something you have not evidenced, it says so and leaves it out — so you decide what to add, rather than discovering an invention in an interview.',
  },
  {
    title: 'The rules it writes to are published',
    body: 'Eighteen rules across seven dimensions, each with the reasoning and the outside sources behind it. The same rulebook the writer is given is the one you can read.',
  },
];
