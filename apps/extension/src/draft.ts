import {
  APPLICATION_LIMITS,
  type ApplicationSource,
  type ApplicationSummary,
  type EmploymentType,
  type NewApplication,
  type WorkMode,
} from '@resumegraph/core';
import type { RawPosting } from './reader.js';

/** The form's fields: the application the candidate is about to save. */
export interface Draft {
  title: string;
  company: string;
  location: string;
  work_mode: WorkMode | '';
  employment_type: EmploymentType | '';
  posting_url: string;
  posting_text: string;
  source: ApplicationSource;
  stage: 'applied' | 'saved';
  /** The posted range, as the page published it (#171): saved, never edited here. */
  salary?: RawPosting['salary'];
  /** The candidate's own note, added to the application after it is created. */
  note: string;
}

/* Query parameters that say how someone arrived, never which job it is. */
const TRACKING =
  /^(utm_|gclid$|fbclid$|msclkid$|mc_[a-z]+$|trk$|trackingid$|refid$|ref$|src$|from$|origin$|lipi$|eboid$)/i;

/**
 * One posting's address however it was reached: no fragment, no tracking
 * parameters, no trailing slash. Two visits to the same job compare equal;
 * two different jobs on the same board (`?jk=…`, `/view/123`) do not.
 */
export function cleanUrl(raw: string): string {
  try {
    const url = new URL(raw);
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING.test(key)) url.searchParams.delete(key);
    }
    url.searchParams.sort();
    const out = url.toString();
    return out.endsWith('/') && url.pathname !== '/' && !url.search
      ? out.slice(0, -1)
      : out;
  } catch {
    return raw;
  }
}

/** The candidate's application for this posting, if they already track it. */
export function trackedAs(
  url: string,
  applications: readonly ApplicationSummary[],
): ApplicationSummary | undefined {
  const here = cleanUrl(url);
  return applications.find(
    (a) => a.posting_url && cleanUrl(a.posting_url) === here,
  );
}

const BOARDS =
  /(^|\.)(linkedin|indeed|glassdoor|ziprecruiter|monster|wellfound|angel|dice|simplyhired|computrabajo|infojobs|bumeran|occ|jobstreet|seek|naukri|stepstone|totaljobs|reed|welcometothejungle|otta|builtin|remoteok|weworkremotely|greenhouse|lever|workable|ashbyhq|smartrecruiters|myworkdayjobs|workday)\./i;

const EMPLOYMENT: Record<string, EmploymentType> = {
  FULL_TIME: 'full_time',
  PART_TIME: 'part_time',
  CONTRACTOR: 'contract',
  CONTRACT: 'contract',
  INTERN: 'internship',
  INTERNSHIP: 'internship',
  TEMPORARY: 'temporary',
};

/** What was read, as the form starts it. Everything stays editable. */
export function draftFrom(raw: RawPosting): Draft {
  let host = '';
  try {
    host = new URL(raw.url).hostname;
  } catch {
    /* not a web page; the form starts blank */
  }
  const employment = (raw.employmentType ?? [])
    .map((e) => EMPLOYMENT[e.toUpperCase().replace(/[\s-]/g, '_')])
    .find(Boolean);
  const text = (raw.description ?? raw.selection ?? '').slice(
    0,
    APPLICATION_LIMITS.postingLength,
  );
  const guessed = fromPageTitle(raw.pageTitle);
  return {
    title: raw.title ?? guessed.title,
    company: raw.company ?? guessed.company ?? '',
    location: raw.location ?? '',
    work_mode: raw.remote ? 'remote' : '',
    employment_type: employment ?? '',
    posting_url: raw.url.startsWith('https://') ? cleanUrl(raw.url) : '',
    posting_text: text,
    source: BOARDS.test(host) ? 'job_board' : 'company_site',
    stage: 'applied',
    ...(raw.salary && { salary: raw.salary }),
    note: '',
  };
}

/**
 * A page title is usually "Role at Company - Place | Site" or "Role - Company |
 * Site". The site comes after the bar and is dropped; "at" or "@" names
 * the company, else the part after the first dash does. A guess, shown in an
 * editable field — never sent without the candidate.
 */
function fromPageTitle(pageTitle: string): { title: string; company?: string } {
  const head = (pageTitle.split(/\s\|\s/)[0] ?? '').trim();
  const [first = '', second] = head.split(/\s[–—-]\s/).map((p) => p.trim());
  /* "at" or "@" only: Spanish titles hold "en" ("Ingeniero en Software"). */
  const at = first.match(/^(.+)\s+(?:at|@)\s+(.+)$/i);
  const clip = (v: string) => v.trim().slice(0, 200);
  if (at) return { title: clip(at[1]), company: clip(at[2]) };
  return { title: clip(first), ...(second && { company: clip(second) }) };
}

/** The form, as the create request: blank optional fields are left out. */
export function toNewApplication(draft: Draft): NewApplication {
  const trimmed = (v: string) => v.trim() || undefined;
  return {
    title: draft.title.trim(),
    company: draft.company.trim(),
    ...(trimmed(draft.location) && { location: draft.location.trim() }),
    ...(draft.work_mode && { work_mode: draft.work_mode }),
    ...(draft.employment_type && { employment_type: draft.employment_type }),
    ...(trimmed(draft.posting_url) && {
      posting_url: draft.posting_url.trim(),
    }),
    ...(trimmed(draft.posting_text) && { posting_text: draft.posting_text }),
    source: draft.source,
    stage: draft.stage,
    tags: [],
    ...(draft.salary && {
      compensation: {
        currency: draft.salary.currency,
        period: draft.salary.period,
        ...(draft.salary.min !== undefined && { posted_min: draft.salary.min }),
        ...(draft.salary.max !== undefined && { posted_max: draft.salary.max }),
      },
    }),
  };
}
