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

/**
 * The product's own social profiles. A network appears in the footer, and in
 * the Organization's `sameAs`, only once its URL is set: an icon pointing at a
 * guessed or empty account is worse than no icon.
 */
export const SOCIAL_LINKS: readonly {
  network: 'linkedin' | 'x' | 'instagram';
  name: string;
  url: string;
}[] = [
  {
    network: 'linkedin',
    name: 'LinkedIn',
    url: 'https://www.linkedin.com/company/resume-graph/',
  },
  { network: 'x', name: 'X', url: 'https://x.com/ResumeGraphio' },
  {
    network: 'instagram',
    name: 'Instagram',
    url: 'https://www.instagram.com/resumegraph.io/',
  },
];

export const TAGLINE =
  'A resume tailored to every job you apply to, with a recruiter’s eye.';

export const DESCRIPTION =
  'Resume Graph helps you tailor your resume to each job. It reads the job ' +
  'post the way a recruiter would, asks you a few simple questions about your ' +
  'work, and helps you write a resume that fits the role — clear, true to ' +
  'you, and easy for hiring software to read.';

/*
 * The home page's product story (`marketing-site-refresh`, #150). Each chapter
 * is a real screen of the product showing one invented candidate, and says only
 * what that screen does.
 */
export const STORY = {
  eyebrow: 'Everything in one place',
  title: 'Your whole job search, from first application to accepted offer.',
  watch: 'Watch a resume get tailored, start to finish',
  lede: 'Follow one senior accountant’s search, one screen at a time.',
  sample: 'Sample data',
  tabs: 'Explore the product',
  freeLine: (resumes: number, assessments: number) =>
    `Applications, calendar and reminders are free on every plan, with no limit. Free also gives you ${resumes} matched resumes or cover letters and ${assessments} skills assessments.`,
  chapters: [
    {
      id: 'tracker',
      tab: 'Job Tracker',
      chip: 'Offer accepted at Harbor & Pine',
      shot: 'board',
      area: 'Applications',
      title: 'Every application, at a glance',
      body: 'Drag a card from Applied to Accepted, see every interview on one calendar, and get reminded before a follow-up slips. It’s free, with no limit.',
      alt: 'A board of accounting applications, with one card in Accepted',
      points: [
        'See every role by stage',
        'Interviews and reminders in one calendar',
        'Keep the resume you sent on each card',
      ],
    },
    {
      id: 'tailoring',
      tab: 'AI Resumes',
      chip: 'Match score: 58% to 92%',
      shot: 'resume',
      area: 'Tailored resumes',
      title: 'A resume made for this job',
      body: 'See what the job asks for and what your resume already shows. Answer a few questions, and it’s written only from what’s true.',
      alt: 'A tailored accounting resume beside its match score and key improvements',
      points: [
        'A match report for each posting',
        'Only from what’s true',
        'ATS-safe templates',
      ],
    },
    {
      id: 'cover-letters',
      tab: 'Cover Letters',
      chip: 'Written from your own answers',
      shot: 'letter',
      area: 'Cover letters',
      title: 'The letter, without the blank page',
      body: 'Written from the same resume and answers, so the two always agree. Edit every word before you send it.',
      alt: 'A cover letter for a Senior Accountant role',
      points: ['Grounded in your real work', 'Edit it freely', 'Ready to send'],
    },
    {
      id: 'assessments',
      tab: 'Assessments',
      chip: '95% on Account Reconciliation',
      shot: 'assessments',
      area: 'Assessments',
      title: 'Prove what you know',
      body: 'Take a skills test on what’s in your profile, see your score, and show it on your public resume if you want to.',
      alt: 'Skills assessments for an accountant, with scores on US GAAP and account reconciliation',
      points: [
        '21 questions a test',
        'Private unless you share it',
        'Retakes bring new questions',
      ],
    },
  ],
};

/** What the product does, for the structured data's `featureList`. */
export const FEATURES = (languages: number) => [
  'Tailors your resume to a job description',
  'Reads each requirement and shows what your resume already covers',
  'Asks a few short questions about your work',
  'ATS-safe resume templates',
  'Cover letters from your matched resume',
  `Translation into ${languages} languages`,
  'A career profile of your whole work history',
  'A free job application tracker, with an interview calendar and reminders',
  'Skills assessments with scores you can share',
  'PDF export',
];

export interface FaqEntry {
  q: string;
  a: string;
}

/** The daily limits behind "unlimited", as the catalog states them. */
export interface SafetyLimits {
  feature: number;
  cover_letter: number;
  assessment: number;
  /** Writing a resume again, never its first writing. */
  rewrite: number;
}

/** The catalog figures the FAQ quotes, handed in so no answer types a number. */
export interface FaqFigures {
  freeLimit: number;
  proLimit: number;
  /** The daily safety limits that stand beside "unlimited". */
  safety: SafetyLimits;
}

/**
 * The FAQ, as a function of the free plan's allowance.
 *
 * A FUNCTION rather than a constant, and the number passed in rather than
 * imported. `vite.config.mts` reaches this module at config-load time — Nx
 * loads that config to compute the project graph, before any project is built —
 * so a module-scope `import { planLimit } from '@resumegraph/core'` here resolves to
 * the package's `dist` entry, which does not exist on a clean checkout. It made
 * the whole graph fail to load, and with it every job in CI.
 *
 * `render.ts` states the same rule for the pricing renderers and takes the
 * catalog as an argument. This is that rule, applied to the one value the copy
 * needs. The number is still DERIVED from the catalog — the caller reads it
 * from the catalog it was handed — so the answer cannot drift from the limit
 * the meter enforces.
 */
export function faqEntries({
  freeLimit,
  proLimit,
  safety,
}: FaqFigures): FaqEntry[] {
  return [
    {
      q: 'How is this different from asking a chatbot to rewrite my resume?',
      a: 'A chatbot only sees what you paste in, and it doesn’t know what the job is looking for. Resume Graph reads the job post first, then asks you a few short questions about your work, the kind a good recruiter would ask. Your new resume is written from your own resume and your answers, so it stays specific and true to you.',
    },
    {
      q: 'Who writes my resume?',
      a: 'An AI model writes the first draft, using only your resume and your answers. If the job asks for something you haven’t shown, it tells you instead of writing it in. You read and edit everything before you send it.',
    },
    {
      q: 'Will recruiters be able to tell it was written with AI?',
      a: 'It reads like you, because it’s built from your own resume and your answers, in your words, to the conventions recruiters expect. You review and edit every line before you send it.',
    },
    {
      q: 'How long does one tailored resume take?',
      a: 'About ten minutes. Most of that is you answering a few short questions, a sentence or two each. Reading the job post and writing the resume take under two minutes.',
    },
    {
      q: 'Can hiring software read it?',
      a: 'Yes. Many companies use an applicant tracking system (ATS) to collect and search resumes. Every template uses a layout these systems read well: a clear reading order, standard section names and plain dates. Where they fit your experience, it uses the job post’s own words. You can also copy your resume out as plain text.',
    },
    {
      q: 'What happens to my resume and my answers?',
      a: 'They are saved privately in your account and used only to make your own resumes and cover letters. They are never shared, never sold, and never used to train AI models. You can delete them whenever you like.',
    },
    {
      q: 'Do I need a credit card to start?',
      a: `No. The free plan gives you ${freeLimit === 1 ? 'one matched resume or cover letter' : `${freeLimit} matched resumes or cover letters`} to use whenever you like. No card, and no trial countdown.`,
    },
    {
      q: 'What does “unlimited” mean on Pro?',
      a: `It means no monthly limit. On Pro, that covers cover letters, resume translations, additions to your career profile, skills assessments and downloads. To stop automated use, there are daily safety limits: ${safety.cover_letter} cover letters, ${safety.feature} translations, ${safety.feature} additions to your career profile and ${safety.assessment} assessments. You can also write resumes again up to ${safety.rewrite} times a day. Downloads, and very fast repeated requests of any kind, are limited by the hour. That is far more than a job search needs.`,
    },
    {
      q: `What happens if I use all ${proLimit} resumes in a month?`,
      a: `Your ${proLimit} matched resumes come back on the first day of the next month. Until then, everything else keeps working: cover letters, translations, your career profile, assessments and downloads. If you need more resumes sooner, you can buy them with Pay as you go, and each one includes its cover letter.`,
    },
    {
      q: 'I’m out of work and can’t pay right now. Can I still use it?',
      a: 'Yes. Through our Back to Work Program, Resume Graph is free for people who are out of work and going through a difficult time: Pro until you find your next job, renewed each period by writing to us again. Email backtowork@resumegraph.io with your account email and an explanation of your situation. A member of our team will contact you to set up your access or answer any questions.',
    },
    {
      q: 'How many questions will it ask me?',
      a: 'Only the ones it needs: one for each thing the job asks for that your resume doesn’t show yet. If your resume is already a close fit, it asks very little. There’s nothing to prepare. Just answer in your own words.',
    },
    {
      q: 'Can I just build and edit a resume, without tailoring it?',
      a: 'Yes. Every template and unlimited editing are on every plan, including the free one, and you can always copy your resume out as plain text. You can download the designed resume too; on the free plan, the file carries a Resume Graph watermark. Tailoring your resume to a job post is where Resume Graph helps the most.',
    },
    {
      q: 'Can it write the cover letter too?',
      a: 'Yes. It’s written from your tailored resume and the same answers, so your letter and your resume tell the same story.',
    },
    {
      q: 'Can I keep track of my job applications here too?',
      a: 'Yes, and it’s free on every plan. Each application goes on a board you move from applied to interviewing to offer. Add interview rounds with their time zone and meeting link, set reminders to follow up, and keep the resume and cover letter you sent linked to each one. You can export everything as a spreadsheet whenever you like.',
    },
    {
      q: 'Is there a Chrome extension?',
      a: 'Yes, Resume Graph for Chrome, free to install. Save any job posting to your tracker in one click, right-click a job description to tailor your resume to it, and fill application forms with your details and the right resume attached. You review every answer and press Submit yourself. Saving and filling are free; each tailored resume uses one from your plan. It works in Chrome, Edge, Brave and Arc.',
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
    title: 'Each job uses its own words',
    body: 'You wrote “month-end reporting.” The job post says “month-end close.” It’s the same experience, but a quick search may not find you.',
    words: ['month-end reporting', 'month-end close'] as const,
    read: 'keywords' as const,
  },
  {
    title: 'Your best work stays hidden',
    body: 'The results you got and the work you led often never reach the page. One general resume can’t bring them out for every job.',
    example: true,
    read: 'impact' as const,
  },
  {
    title: 'Some layouts are hard for software to read',
    body: 'Tables, icons and text boxes can get jumbled when hiring software reads your file. Your details may not come through.',
    parse: {
      jumbled: 'Senior Accountant 2021 Harbor Pine Present CPAs Boston',
      clean: 'Senior Accountant · Harbor & Pine CPAs · 2021–Present',
    },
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
      body: 'Your first tailored resume starts your career profile. Add older resumes and they come together in one place.',
    },
    {
      title: 'You choose what to keep.',
      body: 'After each resume, it offers to save what you shared about your work. You pick what stays.',
    },
    {
      title: 'Free, and yours.',
      body: 'Your career profile is on the free plan. It’s kept until you delete it, and you can do that anytime.',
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

/**
 * The job application tracker band. Every point is something the tracker does
 * today — the board and list, interview rounds with their own time zone and a
 * meeting link to join from, reminders and the weekly view, the CSV export —
 * and "free" is the catalog's own rule: on every plan, never metered.
 *
 * The board in the mock is invented, like every person on this page; it
 * continues the accountant whose career profile is drawn just above.
 */
export const TRACKER = {
  points: [
    {
      title: 'See where every application stands.',
      body: 'Move each job from applied to interviewing to offer on a board, or sort them in a list. Filter by stage and find any role in seconds.',
    },
    {
      title: 'Never miss an interview.',
      body: 'Add each round with its time zone and meeting link. Your calendar shows what’s next, and you join the call in one click.',
    },
    {
      title: 'Remember to follow up.',
      body: 'Set reminders, see what’s due today, and watch how your search is going week by week.',
    },
    {
      title: 'Free, and your data stays yours.',
      body: 'The tracker is on every plan and never counts against your allowance. Export it as a spreadsheet anytime.',
    },
  ],
  mock: {
    title: 'Applications',
    meta: '4 active · 1 interview this week',
    columns: [
      {
        stage: 'Applied',
        cards: [
          { role: 'Senior Accountant', org: 'Brightline Health' },
          { role: 'FP&A Analyst', org: 'Riverstone Group' },
        ],
      },
      {
        stage: 'Interviewing',
        cards: [
          {
            role: 'Finance Manager',
            org: 'Northgate Foods',
            next: 'Next round · Tomorrow, 4:00 PM',
            join: 'Join',
          },
        ],
      },
      {
        stage: 'Offer',
        cards: [{ role: 'Controller', org: 'Aster & Vale' }],
      },
    ],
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
  note: 'That’s all it needs. This goes straight into your resume.',
};

export const AUDIT_MOCK = {
  rows: [
    {
      state: 'ok' as const,
      text: 'Rewrote 3 bullets against <em>“month-end close for a multi-entity group”</em>',
    },
    {
      state: 'ok' as const,
      text: 'Showed <em>close automation</em>, from your answers',
    },
    {
      state: 'gap' as const,
      text: 'Still missing: <em>CPA, or working toward it</em>',
    },
  ],
  foot: 'So you know what to work on next.',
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
    'Example, in five steps: a senior accountant posting is read and its screening terms highlighted; its five requirements are matched against the resume as strong, partial or a gap, a 58% match; one question about close automation is answered — the close went from 10 days to 6; two vague bullets are rewritten into specific ones in the posting’s own terms; and the finished resume is rendered in the Executive template, raising the match to 89%, with four requirements shown and one still missing.',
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
    status: 'Reading the job post…',
  },
  requirements: {
    title: 'What this job asks for',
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
    note: 'That’s all it needs. It goes straight into your resume.',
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
    receipt: '4 of 5 requirements shown · 1 still missing',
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
 * The hero's first screen: a product leader's resume tailored to a payments
 * role, in the Contemporary template. Sofia and both companies are invented.
 * The score matches the resume tab's chip (58% to 92%).
 */
export const HERO_RESUME_SCORE = { before: 58, after: 92 };

export const HERO_RESUME = {
  label:
    'Sample: a senior product manager’s resume tailored to a Group Product Manager role in payments, in the Contemporary template. The match score rose from 58% to 92%, with 10 of 11 requirements shown.',
  job: {
    label: 'Tailored for',
    title: 'Group Product Manager, Payments',
    org: 'Northwind Pay · Remote',
  },
  template: 'Contemporary · ATS-safe',
  score: { label: 'Match score', from: 'up from 58%' },
  met: { label: 'Requirements shown', value: '10 of 11' },
  changes: {
    title: 'What changed',
    items: [
      'Payments results moved to the top',
      'Named Stripe and Adyen, as the post does',
      'Added the team you told us you lead',
    ],
  },
  resume: {
    name: 'Sofia Lindqvist',
    role: 'Senior Product Manager, Payments',
    contact: 'sofia.lindqvist@example.com · (415) 555-0137 · San Francisco, CA',
    summary:
      'Product leader with nine years in payments and fintech. Took two products from launch to $40M in annual revenue and built the teams that run them.',
    experience: [
      {
        title: 'Senior Product Manager, Payments',
        org: 'Lumen Bank',
        dates: '2021-03 — Present',
        bullets: [
          'Led the checkout redesign across 14 markets: conversion up 18%, fraud losses down 22%.',
          'Launched instant payouts on Stripe and Adyen, now $40M in annual revenue.',
          'Lead a team of 4 product managers and 2 designers; set the payments roadmap with the CFO.',
        ],
      },
      {
        title: 'Product Manager',
        org: 'Fieldstone Commerce',
        dates: '2018-01 — 2021-02',
        bullets: [
          'Shipped subscription billing to 3,000 merchants in its first year.',
          'Ran 60+ A/B tests a year and made experiments part of every launch.',
        ],
      },
      {
        title: 'Associate Product Manager',
        org: 'Orbit Analytics',
        dates: '2015-07 — 2017-12',
        bullets: [
          'Took the dashboard builder from beta to 12,000 weekly users.',
        ],
      },
    ],
    education: [
      { degree: 'MBA', school: 'INSEAD', dates: '2013 — 2015' },
      {
        degree: 'BSc, Economics',
        school: 'Stockholm School of Economics',
        dates: '2009 — 2012',
      },
    ],
    skills: [
      { group: 'Product', items: 'Roadmaps · Pricing · Discovery' },
      { group: 'Payments', items: 'Cards · ACH · SEPA · PCI DSS' },
      { group: 'Data', items: 'SQL · Amplitude · Looker' },
    ],
    links: [
      { label: 'linkedin.com/in/sofialindqvist', url: 'https://example.com' },
    ],
    certifications: ['Certified Scrum Product Owner (2019)'],
    custom: [
      {
        heading: 'Speaking',
        entries: [{ title: 'Money20/20 Europe', detail: '2024' }],
      },
    ],
  } as TemplatePreview,
};

/**
 * The demo's match, before and after. Numbers, so they are not copy: both
 * locales show the same run.
 */
export const HERO_DEMO_SCORE = { before: 58, after: 89 };

/** The template the demo's last scene renders — one the catalog calls ATS-safe. */
export const HERO_DEMO_TEMPLATE = 'executive';

/**
 * The recorded walkthrough in the English hero. Files are versioned by name, so
 * `/media/**` can be served immutable; a new cut is a new `v`.
 */
export const HERO_VIDEO = {
  /* For search: the `VideoObject` in the home page's structured data. */
  name: 'How to tailor your resume to a job description with Resume Graph',
  description:
    'Daniela, a senior accountant, pastes a job post, answers a few short questions, and gets a resume tailored to the job. Then she picks a template and writes the cover letter. Under two minutes.',
  uploadDate: '2026-10-09',
  duration: 'PT1M46S',
  language: 'en',
  label:
    'Watch Resume Graph tailor Daniela’s resume to a Senior Accountant job, from sign-up to cover letter.',
  close: 'Close video',
  poster: '/media/demo-v1-poster.jpg',
  sources: [
    { src: '/media/demo-v1-720.mp4', media: '(max-width: 900px)' },
    { src: '/media/demo-v1-1080.mp4' },
  ],
} as const;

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
    title: 'Paste the job post.',
    body: 'Resume Graph lists what the job is asking for, and shows which parts your resume already covers.',
    label:
      'Example: a senior accountant posting split into four requirements, each tagged must-have or nice-to-have and matched against the resume as strong, partial, or a gap',
  },
  {
    figure: 'interview' as const,
    step: '02',
    time: 'About five minutes',
    title: 'Answer a few short questions.',
    body: 'Only about things the job wants that your resume doesn’t show yet. Answer in your own words. There’s nothing to prepare.',
    label:
      'Example: a short question about improving the month-end close, answered by the candidate with a concrete result: from 10 days to 6',
  },
  {
    figure: 'audit' as const,
    step: '03',
    time: 'Under two minutes',
    title: 'Get your tailored resume.',
    body: 'A clear, easy-to-read resume written for this job, plus a short note on what changed and what you could still add.',
    label:
      'Example match report: two requirements now shown in the resume, and one still missing',
  },
];

/**
 * Who it helps, and how much: the further the resume is from the posting, the
 * more it changes.
 *
 * A mechanism, not an outcome. The product asks one question per requirement
 * the resume does not already show and none for the ones it covers, and scores
 * the match before and after against that posting (`match-score.ts` in
 * `libs/core`) — so both cases below are true of every run. No figure here: an
 * improvement rate needs real users' outcomes, and there are none to quote.
 */
export const FIT = {
  cases: [
    {
      kind: 'close' as const,
      title: 'Already a close fit?',
      body: 'It asks almost nothing and sharpens the wording, so the strengths you already have read clearly.',
    },
    {
      kind: 'far' as const,
      title: 'Far from the job?',
      body: 'It asks about the work behind each missing requirement, then rewrites your resume around your answers.',
    },
  ],
  before: 'Before',
  after: 'After',
  foot: 'Either way, you see how well you match the job post, before and after.',
};

/**
 * What comes after the match: the letter, another language, and the file.
 *
 * Below the fold on purpose. The hero sells one thing; this is for a reader
 * who has bought it and wants to know what else is there. The letter's line is
 * the same accountant's, so the section reads as the next page of that story.
 */
export const INCLUDED = {
  letter: {
    title: 'A cover letter that matches.',
    body: 'Written from your tailored resume and your answers, so both tell the same story.',
    more: 'Read the cover letter guide',
    greeting: 'Dear hiring team,',
    line: 'At Lakeshore Brands I cut the month-end close from 10 days to 6 by automating our bank reconciliations…',
  },
  translate: {
    title: 'Your resume in another language.',
    body: (languages: number) =>
      `Translate a finished resume into any of ${languages} languages. Going back to the original is free, as long as you haven’t edited it.`,
  },
  export: {
    title: 'Edit, choose a design, download.',
    body: 'Change any line yourself and switch templates whenever you like, on every plan. Copy it out as plain text for free, or export the designed resume, ready to print, with Pro.',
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
/**
 * The extension's Chrome Web Store page. A literal, not core's
 * `CHROME_EXTENSION_URL`: this module is loaded at config time (see the FAQ
 * note above), before core is built.
 */
export const CHROME_EXTENSION_URL =
  'https://chromewebstore.google.com/detail/gdllmkikpghjofggejfbomdlpicljkoi';

export const FOOTER_COLUMNS = [
  {
    title: 'Product',
    links: [
      { text: 'Why match', href: '/#problem' },
      { text: 'How it works', href: '/#how' },
      { text: 'Pricing', href: '/#pricing' },
      { text: 'FAQ', href: '/#faq' },
      { text: 'Resume examples', href: '/resume-examples' },
      { text: 'Cover letter guide', href: '/cover-letter-guide' },
      { text: 'Blog', href: '/blog' },
    ],
  },
  {
    title: 'Get started',
    links: [
      { text: 'Open the app', href: '%APP_URL%?from=footer' },
      { text: 'Resume creator', href: '%APP_URL%?from=footer' },
      { text: 'Job application tracker', href: '/job-tracker' },
      { text: 'Chrome extension', href: CHROME_EXTENSION_URL },
      { text: 'Job search calendar', href: '/job-search-calendar' },
      { text: 'Skills assessments', href: '/skills-assessments' },
      { text: 'Affiliates', href: '/affiliates' },
      { text: 'Back to Work Program', href: '/back-to-work' },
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
      'Asks about the work behind your resume',
      'Only where it is needed',
      'No',
      'No one to ask',
    ],
    [
      'Every line based on your own experience',
      'Yes, from your resume and your answers',
      'Not always',
      'Yes',
    ],
    [
      'A layout hiring software can read',
      'Every template',
      'Plain text only',
      'Depends on your file',
    ],
    [
      'Tells you what is still missing',
      'Yes, with every resume',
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
    title: 'It asks before it writes',
    body: 'When the job asks for something your resume doesn’t mention, it asks you about it. It writes only what you confirm.',
    example: 'question',
  },
  {
    title: 'It tells you what’s still missing',
    body: 'If the job asks for something you haven’t shown, it says so and leaves it out. You decide what to add, so there are no surprises in the interview.',
    example: 'gaps',
  },
  {
    title: 'Its writing rules are public',
    body: 'Every resume rule it follows is published, with the reason behind it and the sources it comes from. You can read them anytime.',
    example: 'rules',
  },
] as const;

/**
 * A few of the rules, in a reader's words, each pointing at the article that
 * publishes it. Paraphrases of `KNOWLEDGE_BASE` statements, never new claims.
 */
export const RULES = {
  count: (rules: number, areas: number) =>
    `${rules} rules in ${areas} areas, including:`,
  examples: [
    {
      text: 'Each bullet says what you did, how, and the result, in your own numbers.',
      read: 'impact',
    },
    {
      text: 'The posting’s own words, wherever your experience backs them.',
      read: 'keywords',
    },
    {
      text: 'One column and standard section names that hiring software reads.',
      read: 'ats-format',
    },
  ],
  more: 'Read all the rules',
} as const;

/** The masthead's menus. Each line says what the visitor gets, not what it is. */
export const MENU = {
  label: 'Primary',
  open: 'Open menu',
  close: 'Close menu',
  pricing: { text: 'Pricing', href: '/?from=menu#pricing' },
  groups: [
    {
      id: 'product',
      title: 'Product',
      items: [
        {
          icon: 'resume',
          text: 'Resume creator',
          body: 'Paste a job post and get a resume made for it, written only from your real experience.',
          href: '%APP_URL%/try/tailor?from=menu',
        },
        {
          icon: 'board',
          text: 'Job tracker',
          body: 'Keep every application on one free board, from the first send to the accepted offer.',
          href: '/job-tracker',
        },
        {
          icon: 'calendar',
          text: 'Job search calendar',
          body: 'See every interview, deadline and follow-up in one place, in your own time zone.',
          href: '/job-search-calendar',
        },
        {
          icon: 'reminders',
          text: 'Reminders',
          body: 'Get what’s due today and next week in one list, and join a call right from it.',
          href: '/?from=menu#tracker',
        },
        {
          icon: 'letter',
          text: 'Cover letters',
          body: 'Turn your tailored resume into a cover letter for the same job, using your own answers.',
          href: '/?from=menu#cover-letters',
        },
        {
          icon: 'assessments',
          text: 'Skills assessments',
          body: 'Practice on the skills in your profile, review every answer, and share a score if you like.',
          href: '/skills-assessments',
        },
      ],
    },
    {
      id: 'resources',
      title: 'Resources',
      items: [
        {
          icon: 'examples',
          text: 'Resume examples',
          body: 'See a finished resume for each template, written for a real kind of job.',
          href: '/resume-examples',
        },
        {
          icon: 'guide',
          text: 'Cover letter guide',
          body: 'Learn how to write one, with openings by career and full examples.',
          href: '/cover-letter-guide',
        },
        {
          icon: 'blog',
          text: 'Blog',
          body: 'Read short, sourced guides on bullets, keywords, length and format.',
          href: '/blog',
        },
        {
          icon: 'ats',
          text: 'ATS-safe resume format',
          body: 'Find out which layouts hiring software reads well, and which it can jumble.',
          href: '/blog/ats-safe-resume-format',
        },
        {
          icon: 'work',
          text: 'Back to Work Program',
          body: 'Free access for people out of work and in a difficult situation.',
          href: '/back-to-work',
        },
        {
          icon: 'affiliates',
          text: 'Affiliates',
          body: 'Recommend Resume Graph and earn a commission on paid purchases.',
          href: '/affiliates',
        },
      ],
    },
  ],
} as const;
