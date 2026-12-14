/**
 * The values an application form receives, from the resume the
 * candidate is about to attach — so the form and the file say the same thing.
 * Only contact details and the current role: work history and answers stay in
 * the attached resume and with the candidate.
 */
export interface Applicant {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  location?: string;
  city?: string;
  /** A state, province or region. */
  region?: string;
  country?: string;
  linkedin?: string;
  github?: string;
  website?: string;
  currentTitle?: string;
  currentCompany?: string;
  /** The most recent education entry (the resume lists newest first). */
  school?: string;
  degree?: string;
  discipline?: string;
  graduationYear?: string;
}

/** The part of a resume this reads; the API's resume object has more. */
export interface ResumeContact {
  name?: string;
  contact?: { email?: string; phone?: string; location?: string };
  links?: { label?: string; url: string }[];
  experience?: { title?: string; company?: string }[];
  education?: {
    school?: string;
    degree?: string;
    field?: string;
    end?: string;
  }[];
}

const hostOf = (url: string): string => {
  try {
    return new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname
      .replace(/^www\./, '')
      .toLowerCase();
  } catch {
    return '';
  }
};

const clean = (v: string | undefined): string | undefined => {
  const t = v?.replace(/\s+/g, ' ').trim();
  return t ? t : undefined;
};

/* A form's URL field wants the scheme: "linkedin.com/in/ana" → https://… */
const absolute = (url: string | undefined) =>
  url && !/^https?:\/\//i.test(url) ? `https://${url}` : url;

/**
 * "Austin, TX" → Austin / TX; "Madrid, Spain" → Madrid / – / Spain;
 * "Toronto, ON, Canada" → Toronto / ON / Canada. A short code after the city is
 * a state or province; a name is a country.
 */
export function locationParts(location: string | undefined): {
  city?: string;
  region?: string;
  country?: string;
} {
  const parts = (location ?? '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0 || /^remote$/i.test(parts[0])) return {};
  const [city, ...rest] = parts;
  if (rest.length === 0) return { city };
  if (rest.length === 1) {
    return /^[A-Z]{2,3}$/.test(rest[0])
      ? { city, region: rest[0] }
      : { city, country: rest[0] };
  }
  return {
    city,
    region: rest.slice(0, -1).join(', '),
    country: rest[rest.length - 1],
  };
}

export function applicantFrom(resume: ResumeContact): Applicant {
  const fullName = clean(resume.name);
  /* First name at the first space, the rest as last: "Ana María López" → Ana / María López. */
  const space = fullName?.indexOf(' ') ?? -1;
  const firstName = fullName && space > 0 ? fullName.slice(0, space) : fullName;
  const lastName =
    fullName && space > 0 ? fullName.slice(space + 1) : undefined;

  let linkedin: string | undefined;
  let github: string | undefined;
  let website: string | undefined;
  for (const link of resume.links ?? []) {
    const url = absolute(clean(link.url));
    if (!url) continue;
    const host = hostOf(url);
    if (!linkedin && /(^|\.)linkedin\.com$/.test(host)) linkedin = url;
    else if (!github && /(^|\.)github\.com$/.test(host)) github = url;
    else if (!website && host) website = url;
  }

  const location = clean(resume.contact?.location);
  const current = resume.experience?.[0];
  const study = resume.education?.[0];
  /* A year, never "Present": a graduation field asks when it happened. */
  const year = study?.end?.match(/\b(19|20)\d{2}\b/)?.[0];
  return {
    firstName,
    lastName,
    fullName,
    email: clean(resume.contact?.email),
    phone: clean(resume.contact?.phone),
    location,
    ...locationParts(location),
    linkedin,
    github,
    website,
    currentTitle: clean(current?.title),
    currentCompany: clean(current?.company),
    school: clean(study?.school),
    degree: clean(study?.degree),
    discipline: clean(study?.field),
    graduationYear: year,
  };
}

/** The attached file's name: the candidate's name, as recruiters download it. */
export function resumeFileName(applicant: Applicant): string {
  const name = (applicant.fullName ?? 'Resume')
    .replace(/[\\/:*?"<>|]+/g, '')
    .trim();
  return `${name || 'Resume'} - Resume.pdf`;
}
