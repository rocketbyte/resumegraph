import {
  AUDIT_MOCK,
  COVERAGE_LABEL,
  DESCRIPTION,
  FEATURES,
  faqEntries,
  FOOTER_COLUMNS,
  CAREER_PROFILE,
  STORY,
  TRACKER,
  COMPARISON,
  HERO_DEMO,
  HERO_RESUME,
  MENU,
  HERO_VIDEO,
  FIT,
  INCLUDED,
  INTERVIEW_MOCK,
  PROBLEM,
  PROOF,
  RULES,
  REQUIREMENT_MOCK,
  SHOWCASE,
  TAGLINE,
  TEMPLATE_PREVIEW,
  type Coverage,
  type FaqEntry,
  type FaqFigures,
  type SafetyLimits,
  type TemplatePreview,
} from './content.js';
import { ES } from './content.es.js';
import { ARTICLES, type ArticleKey } from './blog.js';
import { PREVIEWS_EN } from './gallery/previews.en.js';
import { PREVIEWS_ES } from './gallery/previews.es.js';
import { exampleSlug } from './gallery/slugs.js';

/** Where the resume examples live, per language. */
export const EXAMPLES_BASE: Record<'en' | 'es', string> = {
  en: '/resume-examples',
  es: '/es/ejemplos-de-curriculum',
};

/**
 * Two languages, one set of renderers.
 *
 * The alternative was a second copy of every renderer with Spanish strings in
 * it, and the reason not to is not tidiness: a duplicated renderer drifts. The
 * pricing grid alone carries the term tabs, the savings line, the billed-every
 * sentence and the "everything in Free, plus" rollup, and a Spanish copy of that
 * would go stale the first time one of them changed — silently, because nobody
 * reads the page they do not speak.
 *
 * So the MARKUP is written once and the WORDS are data. A locale is a bundle of
 * strings; a renderer takes one and knows nothing else about language.
 */
export type Locale = 'en' | 'es';

/** The pages that exist in both languages, and where each one lives. */
/** A resume example page, one per template: `example:harvard`. */
export type ExampleKey = `example:${string}`;

export type PageKey =
  | 'home'
  | 'privacy'
  | 'terms'
  | 'affiliates'
  | 'backToWork'
  | 'coverLetterGuide'
  | 'jobTracker'
  | 'jobCalendar'
  | 'skillsAssessments'
  | 'blog'
  | 'examples'
  | ArticleKey
  | ExampleKey;

/**
 * Every URL, per page, per language.
 *
 * ONE table, because these paths are used three times each — the canonical, the
 * hreflang pair, and the language toggle — and three hand-maintained copies of a
 * URL map is how a site ends up with an hreflang pointing at a 404. The Spanish
 * slugs are translated rather than mirrored (`/es/privacidad`, not
 * `/es/privacy`): a Spanish-language URL is part of what a Spanish-language
 * result is ranked on.
 */
export const PAGE_PATHS: Record<PageKey, Record<Locale, string>> = {
  home: { en: '/', es: '/es' },
  privacy: { en: '/privacy', es: '/es/privacidad' },
  terms: { en: '/terms', es: '/es/terminos' },
  affiliates: { en: '/affiliates', es: '/es/afiliados' },
  backToWork: { en: '/back-to-work', es: '/es/de-vuelta-al-trabajo' },
  jobTracker: { en: '/job-tracker', es: '/es/seguimiento-de-postulaciones' },
  jobCalendar: {
    en: '/job-search-calendar',
    es: '/es/calendario-de-busqueda-de-empleo',
  },
  skillsAssessments: {
    en: '/skills-assessments',
    es: '/es/evaluaciones-de-habilidades',
  },
  coverLetterGuide: {
    en: '/cover-letter-guide',
    es: '/es/guia-carta-de-presentacion',
  },
  blog: { en: '/blog', es: '/es/blog' },
  /*
   * Article paths are DERIVED from the article table rather than listed again.
   * Every one of them is used four times — canonical, both alternates and the
   * toggle — and a second hand-maintained list is how a cluster ends up pointing
   * at a slug that was renamed on one side only.
   */
  ...(Object.fromEntries(
    ARTICLES.map((a) => [
      a.key,
      { en: `/blog/${a.slug.en}`, es: `/es/blog/${a.slug.es}` },
    ]),
  ) as Record<ArticleKey, Record<Locale, string>>),
  examples: { en: EXAMPLES_BASE.en, es: EXAMPLES_BASE.es },
  /*
   * One example per template, slugged from its candidate's role in each
   * language — the role is what someone searches for. Derived, like the
   * articles, so the canonical, the alternates, the toggle and the sitemap
   * cannot disagree about a URL.
   */
  ...(Object.fromEntries(
    Object.keys(PREVIEWS_EN).map((id) => [
      `example:${id}`,
      {
        en: `${EXAMPLES_BASE.en}/${exampleSlug(PREVIEWS_EN[id])}`,
        es: `${EXAMPLES_BASE.es}/${exampleSlug(PREVIEWS_ES[id])}`,
      },
    ]),
  ) as Record<ExampleKey, Record<Locale, string>>),
};

/** Which language each page is written in, and what to call the other one. */
export const LANG_LABEL: Record<Locale, string> = { en: 'EN', es: 'ES' };
export const LANG_NAME: Record<Locale, string> = {
  en: 'English',
  es: 'Español',
};

/**
 * Everything on the site that is words.
 *
 * `ui` is the short, structural end of it — the strings that live inside a
 * renderer rather than inside a content file, and which a half-done translation
 * leaves in English while the prose around them is Spanish. That mix is worse
 * than an untranslated page, because it reads as a machine translation of a
 * product nobody maintains.
 */
export interface SiteCopy {
  lang: Locale;
  tagline: string;
  description: string;
  /* The structured data's feature list; the language count is the catalog's. */
  features: (languages: number) => string[];
  faqEntries: (figures: FaqFigures) => FaqEntry[];
  /*
   * `example` shows the demo's first rewrite.
   */
  /* Captions for the problem cards' small proofs. */
  problemLabels: {
    yours: string;
    posting: string;
    jumbled: string;
    clean: string;
  };
  problem: readonly {
    title: string;
    body: string;
    example?: boolean;
    /* The same experience in the resume's words and the posting's. */
    words?: readonly [string, string];
    /* One job line as hiring software may read a table, and as one column. */
    parse?: { jumbled: string; clean: string };
    /* The blog article that explains this problem in depth. */
    read?: ArticleKey;
  }[];
  /* The comparison table: three columns, one fact per cell. */
  comparison: {
    caption: string;
    cols: readonly string[];
    rows: readonly (readonly string[])[];
  };
  /* The career profile band: its points, and the decorative profile mock. */
  careerProfile: {
    points: readonly { title: string; body: string }[];
    mock: {
      title: string;
      meta: string;
      roles: readonly { role: string; org: string; source: string }[];
      next: string;
      start: string;
    };
  };
  /* The home page's product story: the same six chapters in both languages. */
  menu: {
    label: string;
    open: string;
    close: string;
    pricing: { text: string; href: string };
    groups: readonly {
      id: string;
      title: string;
      items: readonly {
        icon: string;
        text: string;
        body: string;
        href: string;
      }[];
    }[];
  };
  story: {
    /** Over the recorded walkthrough, under the chapters. */
    watch: string;
    eyebrow: string;
    title: string;
    lede: string;
    sample: string;
    /** Names the hero's row of tabs for a screen reader. */
    tabs: string;
    freeLine: (resumes: number, assessments: number) => string;
    chapters: readonly {
      id: string;
      shot: string;
      /** The hero tab, and the one fact floated over its screen. */
      tab: string;
      chip: string;
      area: string;
      title: string;
      body: string;
      alt: string;
      points: readonly string[];
    }[];
  };
  /* The job application tracker band: its points, and the decorative board. */
  tracker: {
    points: readonly { title: string; body: string }[];
    mock: {
      title: string;
      meta: string;
      columns: readonly {
        stage: string;
        cards: readonly {
          role: string;
          org: string;
          next?: string;
          join?: string;
        }[];
      }[];
    };
  };
  coverageLabel: Record<Coverage, string>;
  requirementMock: {
    posting: string;
    meta: string;
    rows: readonly {
      kind: string;
      text: string;
      coverage: Coverage;
    }[];
  };
  interviewMock: {
    title: string;
    progress: string;
    question: string;
    answerLabel: string;
    answer: string;
    note: string;
  };
  auditMock: {
    rows: readonly { state: 'ok' | 'gap'; text: string }[];
    foot: string;
  };
  /** The recorded walkthrough; absent where no cut exists in the language. */
  heroVideo?: {
    name: string;
    description: string;
    /** ISO 8601 date and duration, as `VideoObject` wants them. */
    uploadDate: string;
    duration: string;
    /** The narration's language, which is not always the page's. */
    language: string;
    label: string;
    close: string;
    poster: string;
    sources: readonly { src: string; media?: string }[];
  };
  /*
   * The hero's first screen (#155): a tailored resume in a real template,
   * rendered as markup, with the match it reached and what changed beside it.
   */
  heroResume: {
    label: string;
    job: { label: string; title: string; org: string };
    template: string;
    score: { label: string; from: string };
    met: { label: string; value: string };
    changes: { title: string; items: readonly string[] };
    resume: TemplatePreview;
  };
  heroDemo: {
    label: string;
    window: string;
    steps: readonly string[];
    posting: {
      title: string;
      company: string;
      lines: readonly string[];
      resume: { label: string; file: string; meta: string };
      status: string;
    };
    requirements: {
      title: string;
      scoreLabel: string;
      rows: readonly { kind: string; text: string; coverage: Coverage }[];
    };
    question: {
      progress: string;
      next: string;
      text: string;
      answerLabel: string;
      answer: string;
      note: string;
    };
    rewrite: {
      title: string;
      before: string;
      after: string;
      fresh: string;
      pairs: readonly { before: string; after: string }[];
    };
    result: {
      template: string;
      actions: readonly string[];
      scoreLabel: string;
      receipt: string;
      resume: TemplatePreview;
    };
  };
  /*
   * The subscribe band. Rendered only when a destination is configured — see
   * `resolveSubscribeUrl`.
   */
  subscribe: {
    title: string;
    body: string;
    label: string;
    placeholder: string;
    cta: string;
    note: string;
  };
  /* Who it helps, and how much — see FIT in content.ts. */
  fit: {
    cases: readonly {
      kind: 'close' | 'far';
      title: string;
      body: string;
    }[];
    before: string;
    after: string;
    foot: string;
  };
  /*
   * The plan catalog in this language. The catalog in `libs/core` is written
   * in English and is the one source of what each plan includes; a locale
   * translates its sentences rather than restating them, so the plans cannot
   * be described two ways. Absent for English, which prints the catalog.
   * `line` returns undefined for a sentence it does not know — the test that
   * walks the whole catalog turns that into a failure.
   */
  planText?: {
    taglines: Record<string, string>;
    creditsName: string;
    line: (english: string) => string | undefined;
  };
  /* The footer's payment marks — the same words the app's checkout uses. */
  payMarks: { heading: string; note: string };
  /* The accessible name of a social icon: "Resume Graph on LinkedIn". */
  socialLabel: (network: string) => string;
  /* The honesty band — see PROOF in content.ts. */
  /*
   * `example` names what each beat shows under its sentence, drawn from the
   * hero demo or the rulebook, so the three cards share one shape.
   */
  proof: readonly {
    title: string;
    body: string;
    example: 'question' | 'gaps' | 'rules';
  }[];
  /*
   * The rulebook under the "rules are public" beat. The counts are arguments,
   * read from `KNOWLEDGE_BASE`, so the page cannot advertise a stale number.
   */
  rules: {
    count: (rules: number, areas: number) => string;
    examples: readonly { text: string; read: ArticleKey }[];
    more: string;
  };
  /*
   * What comes after the match. The language count is a function argument
   * because it is read from the catalog, never typed into a sentence.
   */
  included: {
    letter: {
      title: string;
      body: string;
      greeting: string;
      line: string;
      /* The link to the cover letter guide. */
      more: string;
    };
    translate: { title: string; body: (languages: number) => string };
    export: { title: string; body: string; file: string; action: string };
  };
  showcase: readonly {
    figure: 'requirements' | 'interview' | 'audit';
    step: string;
    time: string;
    title: string;
    body: string;
    label: string;
  }[];
  /*
   * The template gallery. `previews` is keyed by the template id from the
   * catalog in `libs/core` and is asserted against it in both directions, so a
   * template added to the product fails this build rather than quietly not
   * existing on the site.
   */
  templateGallery: {
    eyebrow: string;
    /* No count: the number of templates is not a selling point to state. */
    heading: string;
    lede: string;
    selectLabel: string;
    /* The carousel's buttons, which only the page script creates. */
    prev: string;
    next: string;
    /** Reads "Select Template — Harvard" to a screen reader. */
    selectFor: (template: string) => string;
    /*
     * Shown only on a template that actually declares format guarantees, so the
     * badge is read off the catalog rather than asserted by the page.
     */
    atsBadge: string;
    atsBadgeFor: (template: string) => string;
    /** Section headings inside the preview paper. */
    sections: {
      experience: string;
      skills: string;
      education: string;
      profile: string;
      links: string;
      certifications: string;
    };
    previews: Record<string, TemplatePreview>;
  };
  footerColumns: readonly {
    title: string;
    links: readonly { text: string; href: string }[];
  }[];
  ui: {
    termTabs: Record<string, string>;
    billingPeriodFor: (plan: string) => string;
    perMonth: string;
    billedEvery: (amount: string, every: string) => string;
    saving: (amount: string, percent: string) => string;
    savingBase: string;
    recommended: string;
    noSubscription: string;
    everythingIn: (plan: string) => string;
    /** Opens a long plan list on a phone, which shows its first four lines. */
    allFeatures: (n: number) => string;
    /* What "unlimited" means, beside every plan that says it. */
    unlimitedNote: (safety: SafetyLimits) => string;
    startOn: (plan: string) => string;
    creditsBilled: (min: number) => string;
    /** The cheaper unit prices for buying more, already listed. */
    creditsVolume: (tiers: string) => string;
    /** One cheaper band: its unit price and the quantity it starts at. */
    volumeTier: (price: string, from: number) => string;
    creditsCta: string;
    perResume: string;
    month: string;
    months: (n: number) => string;
    langSwitchLabel: string;
    /*
     * The hero's reassurance line.
     *
     * It states no allowance ON PURPOSE. This line read "Free for 3 a month"
     * while `PLANS.free.limit` was 1 and the FAQ below it said "one" — the
     * most-read copy on the site over-promising three times the real number, on
     * a product whose whole claim is that it does not invent things. A hero
     * reassurance is the wrong place for a figure that has to stay in step with
     * the meter; the pricing grid states it, rendered from the catalog.
     *
     * Still rendered through a marker rather than typed into the page, so the
     * next person cannot put a number back here by hand.
     */
    heroTrust: string;
    /*
     * Under the hero's call to action: the free allowance, from the catalog.
     * Not a user count (see the copy discipline in `content.ts`). The phrase
     * `heroProofFigure` returns is set in bold.
     */
    heroProof: (resumes: number) => string;
    heroProofFigure: (resumes: number) => string;
  };
  affiliate: {
    /* Written as functions of the terms, so repricing a rate or changing a
       condition needs no copy edit — the same rule the pricing catalog follows. */
    rateTitle: (purchase: 'monthly' | 'longer' | 'credits') => string;
    rateBody: (percent: number, months: number) => string;
    exampleMonthly: (
      each: string,
      total: string,
      months: number,
      plan: string,
    ) => string;
    exampleLonger: (
      amount: string,
      price: string,
      months: number,
      plan: string,
    ) => string;
    exampleCredits: (amount: string, count: number, price: string) => string;
    note: (plan: string) => string;
    terms: {
      window: (days: number) => string;
      duration: (months: number) => string;
      paidOnly: string;
      kept: (days: number) => string;
      payout: (minimum: string) => string;
    };
  };
}

const EN_COPY: SiteCopy = {
  lang: 'en',
  tagline: TAGLINE,
  description: DESCRIPTION,
  features: FEATURES,
  faqEntries,
  problemLabels: {
    yours: 'You wrote',
    posting: 'The posting says',
    jumbled: 'A table, as software may read it',
    clean: 'One column',
  },
  problem: PROBLEM,
  comparison: COMPARISON,
  careerProfile: CAREER_PROFILE,
  menu: MENU,
  story: STORY,
  tracker: TRACKER,
  coverageLabel: COVERAGE_LABEL,
  requirementMock: { ...REQUIREMENT_MOCK, meta: '4 requirements' },
  interviewMock: { ...INTERVIEW_MOCK, title: 'Quick questions' },
  auditMock: AUDIT_MOCK,
  heroResume: HERO_RESUME,
  heroDemo: HERO_DEMO,
  heroVideo: HERO_VIDEO,
  subscribe: {
    title: 'Know what’s new.',
    body: 'Occasional notes on new templates, new rules in the guide, and what changed.',
    label: 'Email address',
    placeholder: 'you@example.com',
    cta: 'Keep me posted',
    note: 'No spam. Unsubscribe in one click, any time.',
  },
  fit: FIT,
  proof: PROOF,
  socialLabel: (network) => `Resume Graph on ${network}`,
  payMarks: {
    heading: 'Secure payment',
    note: 'Card details are entered on PayPal’s own encrypted fields and never reach our servers.',
  },
  rules: RULES,
  showcase: SHOWCASE,
  included: INCLUDED,
  templateGallery: {
    eyebrow: 'Templates for every profession',
    heading: 'Resume templates, all easy for hiring software to read.',
    lede: 'Single-column and two-column designs, from classic to executive and creative. All are ATS-friendly, so hiring software can read them. Pick one and start from it.',
    selectLabel: 'Select Template',
    prev: 'Previous templates',
    next: 'More templates',
    selectFor: (template) => `Select the ${template} template`,
    atsBadge: 'ATS-safe',
    /*
     * The badge LINKS to the article that proves the claim. It reads as a
     * label, so the destination is named for a screen reader rather than left
     * to a bare "ATS-safe" among four identical ones.
     */
    atsBadgeFor: (template) => `Why the ${template} template is ATS-safe`,
    sections: {
      experience: 'Experience',
      skills: 'Technical Skills',
      education: 'Education',
      profile: 'Professional Summary',
      links: 'Links',
      certifications: 'Certifications',
    },
    previews: TEMPLATE_PREVIEW,
  },
  footerColumns: FOOTER_COLUMNS,
  ui: {
    termTabs: { monthly: 'Monthly', quarterly: 'Quarterly', annual: 'Annual' },
    billingPeriodFor: (plan) => `Billing period for ${plan}`,
    perMonth: '/ month',
    billedEvery: (amount, every) => `${amount} billed every ${every}`,
    saving: (amount, percent) =>
      `Saves ${amount} (${percent}%) against paying monthly`,
    savingBase: 'The rate the other terms are measured against.',
    recommended: 'Recommended',
    noSubscription: 'No subscription',
    everythingIn: (plan) => `Everything in ${plan}, plus`,
    allFeatures: (n) => `See all ${n} features`,
    unlimitedNote: ({ feature, cover_letter, assessment }) =>
      `Unlimited means no monthly limit. To stop automated use, each feature allows up to ${feature} a day, cover letters ${cover_letter} and assessments ${assessment}.`,
    startOn: (plan) => `Start on ${plan}`,
    creditsBilled: (min) =>
      `Buy as many as you need, from ${min} up. You pay once.`,
    creditsVolume: (tiers) => `Less per resume when you buy more: ${tiers}.`,
    volumeTier: (price, from) => `${price} from ${from}`,
    creditsCta: 'Choose how many',
    perResume: 'per resume',
    month: 'month',
    months: (n) => `${n} months`,
    langSwitchLabel: 'Ver en español',
    heroTrust:
      'About 10 minutes · Built from your own experience · Delete it any time',
    heroProof: (n) =>
      n === 1
        ? 'Your first resume is free, no card needed · Your data never trains AI'
        : `Your first ${n} resumes are free, no card needed · Your data never trains AI`,
    heroProofFigure: (n) => (n === 1 ? 'first resume' : `first ${n} resumes`),
  },
  affiliate: {
    rateTitle: (purchase) =>
      purchase === 'monthly'
        ? 'They subscribe, paying monthly'
        : purchase === 'longer'
          ? 'They pay for a quarter or a year'
          : 'They buy resume credits',
    rateBody: (percent, months) =>
      `You earn ${percent}% of each of these payments in their first ${months} months.`,
    exampleMonthly: (each, total, months, plan) =>
      `${each} a month on ${plan}: ${total} over ${months} months`,
    exampleLonger: (amount, price, months, plan) =>
      `${amount} on ${months} months of ${plan} at ${price}`,
    exampleCredits: (amount, count, price) =>
      `${amount} on ${count} credits at ${price}`,
    note: (plan) => `Worked against ${plan} and the prices on the`,
    terms: {
      window: (days) =>
        `A purchase counts when it is made within ${days} days of first following your link. After that, nothing is earned.`,
      duration: (months) =>
        `You earn on their purchases for ${months} months from the first one, not for life.`,
      paidOnly:
        'Only paid purchases earn commission. A free account earns nothing.',
      kept: (days) =>
        `Commission is earned on money we keep: a refunded or charged-back payment earns nothing, so each payment is held ${days} days before it is payable.`,
      payout: (minimum) =>
        `Paid monthly by PayPal once your balance reaches ${minimum}, calculated on what they paid, excluding tax.`,
    },
  },
};

export const LOCALES: Record<Locale, SiteCopy> = { en: EN_COPY, es: ES };

/** The English bundle, for renderers whose callers do not name a locale. */
export const EN = EN_COPY;
