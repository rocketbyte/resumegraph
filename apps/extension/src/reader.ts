/**
 * What the page says about the job, as read from it. Raw on purpose — the
 * popup turns it into an application draft; this only reads.
 */
export interface RawPosting {
  url: string;
  pageTitle: string;
  /** From the page's schema.org `JobPosting`, when it publishes one. */
  title?: string;
  company?: string;
  location?: string;
  /** `jobLocationType: TELECOMMUTE`, or a location written as remote. */
  remote?: boolean;
  /** schema.org's `employmentType`, as the page wrote it. */
  employmentType?: string[];
  /** The description, as plain text. */
  description?: string;
  /** What the candidate had selected, when the page published no description. */
  selection?: string;
  /** schema.org `baseSalary`, when the page publishes one (#171). */
  salary?: {
    currency: string;
    period: 'year' | 'month' | 'hour';
    min?: number;
    max?: number;
  };
}

/**
 * Reads the job posting on the current page.
 *
 * Runs INSIDE the page, through `chrome.scripting.executeScript({ func })`,
 * which serialises the function: it must use nothing from outside its own body
 * — no imports, no helpers, no constants. Everything it needs is declared here.
 *
 * It looks for schema.org `JobPosting` in every JSON-LD block — the data job
 * sites publish so search engines can list their jobs — through `@graph`s,
 * arrays and nested values, and turns the description's HTML into text. A
 * page without one still yields its title and the candidate's selection.
 */
export function readPosting(doc: Document = document): RawPosting {
  type Json = Record<string, unknown>;
  const isObject = (v: unknown): v is Json =>
    typeof v === 'object' && v !== null && !Array.isArray(v);
  const text = (v: unknown): string | undefined =>
    typeof v === 'string' && v.trim() ? v.trim() : undefined;
  const isJob = (node: Json) => {
    const type = node['@type'];
    return Array.isArray(type)
      ? type.includes('JobPosting')
      : type === 'JobPosting';
  };

  /* Depth-first through whatever shape the site chose. */
  const findJob = (node: unknown, depth = 0): Json | undefined => {
    if (depth > 6) return undefined;
    if (Array.isArray(node)) {
      for (const item of node) {
        const found = findJob(item, depth + 1);
        if (found) return found;
      }
      return undefined;
    }
    if (!isObject(node)) return undefined;
    if (isJob(node)) return node;
    for (const value of Object.values(node)) {
      if (typeof value === 'object') {
        const found = findJob(value, depth + 1);
        if (found) return found;
      }
    }
    return undefined;
  };

  let job: Json | undefined;
  for (const script of Array.from(
    doc.querySelectorAll('script[type="application/ld+json"]'),
  )) {
    try {
      job = findJob(JSON.parse(script.textContent ?? ''));
    } catch {
      /* One malformed block does not hide the others. */
    }
    if (job) break;
  }

  /*
   * The same vocabulary as microdata (`itemscope itemtype=".../JobPosting"`
   * with `itemprop`s in the markup), which boards such as Get on Board publish
   * instead of JSON-LD. Read into the JSON-LD shape so one reader serves both.
   */
  const valueOf = (el: Element, name: string): unknown => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'meta') return el.getAttribute('content') ?? '';
    if (tag === 'time') return el.getAttribute('datetime') ?? el.textContent;
    if (tag === 'a' || tag === 'link') return el.getAttribute('href');
    if (tag === 'img') return el.getAttribute('src');
    /* The description keeps its markup: it is turned into text below. */
    return name === 'description' ? el.innerHTML : (el.textContent ?? '');
  };
  const microdata = (scope: Element, depth = 0): Json => {
    const out: Json = {
      '@type': (scope.getAttribute('itemtype') ?? '').split('/').pop(),
    };
    const walk = (el: Element) => {
      for (const child of Array.from(el.children)) {
        const props = (child.getAttribute('itemprop') ?? '')
          .split(/\s+/)
          .filter(Boolean);
        for (const name of props) {
          if (name in out) continue; // the first value of a property wins
          out[name] = child.hasAttribute('itemscope')
            ? depth < 4
              ? microdata(child, depth + 1)
              : undefined
            : valueOf(child, name);
        }
        /* A nested item's properties are its own, not this item's. */
        if (!child.hasAttribute('itemscope')) walk(child);
      }
    };
    walk(scope);
    return out;
  };
  if (!job) {
    const scope = doc.querySelector('[itemscope][itemtype*="JobPosting"]');
    if (scope) job = microdata(scope);
  }

  /* HTML to readable text: block ends become line breaks, entities decode. */
  const plain = (html: string): string => {
    const holder = doc.createElement('div');
    holder.innerHTML = html
      .replace(/<\s*br\s*\/?>/gi, '\n')
      .replace(/<\/(p|h[1-6]|ul|ol)>/gi, '\n\n')
      .replace(/<\/(div|li|tr)>/gi, '\n')
      .replace(/<li[^>]*>/gi, '• ');
    return (holder.textContent ?? '')
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  };

  const nameOf = (v: unknown): string | undefined =>
    text(v) ?? (isObject(v) ? text(v['name']) : undefined);

  const placeOf = (v: unknown): string | undefined => {
    const one = Array.isArray(v) ? v[0] : v;
    if (!isObject(one)) return text(one);
    const address = isObject(one['address']) ? one['address'] : one;
    const parts = [
      text(address['addressLocality']),
      text(address['addressRegion']),
      nameOf(address['addressCountry']),
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(', ') : text(one['name']);
  };

  const selection = text(doc.defaultView?.getSelection?.()?.toString());
  const base: RawPosting = {
    url: doc.location?.href ?? '',
    pageTitle: (doc.title || '').trim(),
    ...(selection && { selection }),
  };
  if (!job) return base;

  /* `baseSalary`: a MonetaryAmount whose value is a number or a QuantitativeValue. */
  const salaryOf = (v: unknown): RawPosting['salary'] => {
    const amount = Array.isArray(v) ? v[0] : v;
    if (!isObject(amount)) return undefined;
    const currency = text(amount['currency'])?.toUpperCase();
    if (!currency || !/^[A-Z]{3}$/.test(currency)) return undefined;
    const value = amount['value'];
    const range = isObject(value) ? value : { value };
    const unit = String(range['unitText'] ?? amount['unitText'] ?? 'YEAR')
      .toUpperCase()
      .trim();
    const period =
      unit === 'HOUR'
        ? 'hour'
        : unit === 'MONTH'
          ? 'month'
          : unit === 'YEAR'
            ? 'year'
            : undefined;
    if (!period) return undefined;
    const num = (n: unknown) => {
      const x = typeof n === 'string' ? Number(n.replace(/[,\s]/g, '')) : n;
      return typeof x === 'number' && Number.isFinite(x) && x >= 0
        ? Math.round(x)
        : undefined;
    };
    const min = num(range['minValue']) ?? num(range['value']);
    const max = num(range['maxValue']) ?? num(range['value']);
    if (min === undefined && max === undefined) return undefined;
    if (min !== undefined && max !== undefined && min > max) return undefined;
    return { currency, period, min, max };
  };

  const location = placeOf(job['jobLocation']);
  const remote =
    String(job['jobLocationType'] ?? '').toUpperCase() === 'TELECOMMUTE' ||
    /\bremote\b/i.test(location ?? '');
  const employment = job['employmentType'];
  const description = text(job['description']);
  return {
    ...base,
    title: text(job['title']),
    company: nameOf(job['hiringOrganization']),
    location,
    remote,
    employmentType: (Array.isArray(employment) ? employment : [employment])
      .map((e) => text(e))
      .filter((e): e is string => Boolean(e)),
    description: description ? plain(description) : undefined,
    salary: salaryOf(job['baseSalary']),
  };
}
