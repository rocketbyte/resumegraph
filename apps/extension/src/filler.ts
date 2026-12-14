import type { Applicant } from './applicant.js';

/** A field the filler knows how to fill: one of the applicant's values. */
export type FieldKind = keyof Applicant;

export interface AutofillRequest {
  /** `detect` reads only; `fill` writes. Detect never changes the page. */
  mode: 'detect' | 'fill';
  values?: Applicant;
  /** The resume, as base64 — the only shape `executeScript` arguments take. */
  file?: { name: string; base64: string };
  /** The cover letter: its PDF for a letter upload, its text for a letter box. */
  letter?: { file?: { name: string; base64: string }; text?: string };
}

export interface AutofillReport {
  /** The kinds of field found (detect) or filled (fill), in page order. */
  fields: FieldKind[];
  /** Whether the page has a resume upload (detect) or it now holds the file (fill). */
  upload: boolean;
  /** Whether the page asks for a cover letter (detect) or now holds one (fill). */
  letter: boolean;
  /** Required fields still empty after filling: the candidate's to answer. */
  requiredLeft: number;
}

/**
 * Detects and fills an application form's contact and education fields, and
 * its resume and cover letter uploads.
 *
 * Runs INSIDE the page, through `chrome.scripting.executeScript({ func, args })`,
 * which serialises the function: it must use nothing from outside its own body.
 *
 * Conservative by design. A field is filled only when it is visible, enabled,
 * empty, a text-like input or textarea, and described — by `autocomplete`
 * first, then its label, `aria-label`, placeholder, `name` and `id` — as one of
 * the contact fields, with nothing in its description that makes it someone
 * else's (a reference, an emergency contact) or a question (salary, sponsorship,
 * demographics, "why"). Selects, radios and checkboxes are never touched: those
 * are the screening questions, and they are the candidate's to answer. Nothing
 * is ever submitted.
 */
export async function autofill(
  request: AutofillRequest,
  doc: Document = document,
): Promise<AutofillReport> {
  type Kind =
    | 'firstName'
    | 'lastName'
    | 'fullName'
    | 'email'
    | 'phone'
    | 'location'
    | 'city'
    | 'region'
    | 'country'
    | 'linkedin'
    | 'github'
    | 'website'
    | 'currentTitle'
    | 'currentCompany'
    | 'school'
    | 'degree'
    | 'discipline'
    | 'graduationYear';
  type Field = HTMLInputElement | HTMLTextAreaElement;

  const view = doc.defaultView;
  const TEXTUAL = new Set(['', 'text', 'email', 'tel', 'url', 'search']);

  /* Someone else's details, or a question: never ours to fill. */
  const DENY =
    /(refer(ence|ee|ral)|emergency|manager|supervisor|recruiter|guardian|parent|spouse|salary|compensation|pay\b|wage|rate\b|sponsor|visa|authori[sz]|citizen|gender|pronoun|race|ethnic|veteran|disab|criminal|why|tell us|describe|explain|cover\s*letter|message|comment|question|password|captcha|search|preferred|nickname|apodo|start date|notice|referred by|how did you hear|source|\b(do|have|will|would|can|did|were)\s+you\b|\bare you (?!based|located))/i;

  /* The cover letter has its own slot, filled only from the letter. */
  const LETTER = /cover\s*letter|carta de presentaci/i;

  const AUTOCOMPLETE: Record<string, Kind> = {
    'given-name': 'firstName',
    'family-name': 'lastName',
    name: 'fullName',
    email: 'email',
    tel: 'phone',
    'tel-national': 'phone',
    'address-level2': 'city',
    'address-level1': 'region',
    country: 'country',
    'country-name': 'country',
    'organization-title': 'currentTitle',
    organization: 'currentCompany',
  };

  /* Ordered: the first pattern that matches decides. */
  const PATTERNS: [Kind, RegExp][] = [
    ['email', /e-?mail/i],
    ['linkedin', /linked\s*-?in/i],
    ['github', /git\s*hub/i],
    [
      'website',
      /(website|portfolio|personal\s*(site|url|page)|blog|other\s*url)/i,
    ],
    ['phone', /(phone|mobile|cell|tel\b|telephone)/i],
    ['firstName', /(\bfirst\b|given|fore)\s*-?_?name|^f_?name$|first_?name/i],
    [
      'lastName',
      /(\blast\b|family|sur)\s*-?_?name|^l_?name$|last_?name|surname/i,
    ],
    [
      'currentCompany',
      /(current|present|most recent)\s*(company|employer|organi[sz]ation)/i,
    ],
    [
      'currentTitle',
      /(current|present|most recent)\s*(job\s*|position\s*|role\s*)?(title|role|position)/i,
    ],
    [
      'graduationYear',
      /((graduation|grad)\s*-?_?(year|date)|year of graduation|end year)/i,
    ],
    ['discipline', /(discipline|field of study|area of study|\bmajor\b)/i],
    ['degree', /\bdegree\b/i],
    ['school', /(school|university|college|institution)/i],
    ['city', /(\bcity\b|\btown\b|ciudad)/i],
    ['region', /(\bstate\b|\bprovince\b|\bregion\b|provincia|estado)/i],
    ['country', /(\bcountry\b|\bpa[ií]s\b)/i],
    [
      'location',
      /(\blocation\b|where are you (based|located)|current address|^address$|ubicaci[oó]n)/i,
    ],
    [
      'fullName',
      /(full\s*-?_?name|your name|legal name|^name$|^name\b|candidate name|applicant name)/i,
    ],
  ];

  const esc = (v: string) =>
    typeof CSS !== 'undefined' && CSS.escape
      ? CSS.escape(v)
      : v.replace(/["\\]/g, '\\$&');

  const textOf = (el: Element | null | undefined) =>
    (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

  const labelOf = (el: Field): string => {
    const parts: string[] = [];
    if (el.id) {
      for (const label of Array.from(
        doc.querySelectorAll(`label[for="${esc(el.id)}"]`),
      )) {
        parts.push(textOf(label));
      }
    }
    const wrapping = el.closest('label');
    if (wrapping) parts.push(textOf(wrapping));
    const by = el.getAttribute('aria-labelledby');
    if (by) {
      for (const id of by.split(/\s+/))
        parts.push(textOf(doc.getElementById(id)));
    }
    return parts.filter(Boolean).join(' ');
  };

  /* What a person reads beside the field. */
  const humanText = (el: Field): string =>
    [labelOf(el), el.getAttribute('aria-label'), el.getAttribute('placeholder')]
      .filter(Boolean)
      .join(' | ');

  const describe = (el: Field): string =>
    [humanText(el), el.getAttribute('name'), el.id].filter(Boolean).join(' | ');

  /*
   * Generic machine names boards give every custom field — Greenhouse's
   * `question_123`, Lever's `cards[…][field0]` — say nothing about the field,
   * so they never trip the deny-list: a field labelled "LinkedIn Profile" is a
   * LinkedIn field whatever its id.
   */
  const GENERIC = /\b(question|answers?|cards?|fields?)(?=[\W_\d]|$)|_\d+/gi;
  const denied = (el: Field): boolean => {
    const human = humanText(el);
    const machine = [el.getAttribute('name'), el.id]
      .filter(Boolean)
      .join(' ')
      .replace(GENERIC, ' ');
    return DENY.test(human) || DENY.test(machine);
  };

  const visible = (el: Element): boolean => {
    const style = view?.getComputedStyle(el);
    if (style && (style.display === 'none' || style.visibility === 'hidden')) {
      return false;
    }
    return !el.closest('[hidden],[aria-hidden="true"]');
  };

  const kindOf = (el: Field): Kind | undefined => {
    const auto = (el.getAttribute('autocomplete') ?? '')
      .toLowerCase()
      .split(/\s+/)
      .pop();
    if (auto && AUTOCOMPLETE[auto]) return AUTOCOMPLETE[auto];
    const text = describe(el);
    if (!text || denied(el)) return undefined;
    for (const [kind, pattern] of PATTERNS) {
      if (pattern.test(text)) return kind;
    }
    return undefined;
  };

  const candidates = (): { el: Field; kind: Kind }[] => {
    const out: { el: Field; kind: Kind }[] = [];
    for (const el of Array.from(
      doc.querySelectorAll<Field>('input, textarea'),
    )) {
      if (el instanceof HTMLInputElement && !TEXTUAL.has(el.type)) continue;
      if (el.disabled || el.readOnly || !visible(el)) continue;
      if (el.value.trim()) continue; // never overwrite an answer
      const kind = kindOf(el);
      if (kind) out.push({ el, kind });
    }
    return out;
  };

  const files = Array.from(
    doc.querySelectorAll<HTMLInputElement>('input[type="file"]'),
  ).filter((el) => !el.disabled);

  const uploadOf = (): HTMLInputElement | undefined => {
    const named = files.find(
      (el) =>
        /(r[e\u00e9]sum[e\u00e9]|\bcv\b|curriculum)/i.test(describe(el)) &&
        !LETTER.test(describe(el)),
    );
    if (named) return named;
    const single = files.length === 1 ? files[0] : undefined;
    return single && !/cover/i.test(describe(single)) ? single : undefined;
  };

  /* The letter: an upload for it, else a box to type it in. */
  const letterUploadOf = (): HTMLInputElement | undefined =>
    files.find((el) => LETTER.test(describe(el)) || /cover/i.test(el.name));

  const letterBoxOf = (): Field | undefined =>
    Array.from(doc.querySelectorAll<Field>('textarea, input')).find(
      (el) =>
        (el instanceof HTMLTextAreaElement ||
          TEXTUAL.has((el as HTMLInputElement).type)) &&
        !el.disabled &&
        !el.readOnly &&
        visible(el) &&
        LETTER.test(describe(el)),
    );

  /* A PDF into an upload, through the DataTransfer a drop would use. */
  const attach = (
    input: HTMLInputElement,
    file: { name: string; base64: string },
  ): boolean => {
    if (typeof DataTransfer === 'undefined') return false;
    try {
      const bytes = Uint8Array.from(atob(file.base64), (c) => c.charCodeAt(0));
      const transfer = new DataTransfer();
      transfer.items.add(
        new File([bytes], file.name, { type: 'application/pdf' }),
      );
      input.files = transfer.files;
      for (const type of ['input', 'change']) {
        input.dispatchEvent(new Event(type, { bubbles: true }));
      }
      return (input.files?.length ?? 0) > 0;
    } catch {
      /* A site that forbids setting files keeps its own picker. */
      return false;
    }
  };

  /* Frameworks (React, Vue) read the prototype's setter and these events. */
  const setValue = (el: Field, value: string) => {
    const proto =
      el instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(el, value);
    else el.value = value;
    for (const type of ['input', 'change']) {
      el.dispatchEvent(new Event(type, { bubbles: true }));
    }
    el.dispatchEvent(new Event('blur'));
  };

  const found = candidates();
  const upload = uploadOf();
  const letterUpload = letterUploadOf();
  const letterBox = letterBoxOf();

  if (request.mode === 'detect') {
    return {
      fields: found.map((f) => f.kind),
      upload: Boolean(upload),
      letter: Boolean(letterUpload || letterBox),
      requiredLeft: 0,
    };
  }

  const values = request.values ?? {};
  const set: { el: Field; kind: Kind }[] = [];
  const usedOnce = new Set<Kind>();
  for (const { el, kind } of found) {
    /* A city box with no city of its own takes the whole location. */
    const value =
      values[kind] ?? (kind === 'city' ? values.location : undefined);
    if (!value) continue;
    /* One full-name box per form: a second "name" field is someone else's. */
    if (kind === 'fullName' && usedOnce.has('fullName')) continue;
    usedOnce.add(kind);
    setValue(el, value);
    set.push({ el, kind });
  }
  /*
   * Some fields only keep a value picked from their own list (Lever's
   * location search clears typed text). Give the page a moment, then report
   * only what stuck — never a field the candidate will find empty.
   */
  if (set.length > 0) await new Promise((done) => setTimeout(done, 400));
  const filled = set.filter(({ el }) => el.value.trim()).map((f) => f.kind);

  /* A file the candidate already chose stays: never replace their choice. */
  let attached = (upload?.files?.length ?? 0) > 0;
  if (upload && !attached && request.file) {
    attached = attach(upload, request.file);
  }

  /* The letter: the upload when there is one, else its text in the box. */
  let letter =
    (letterUpload?.files?.length ?? 0) > 0 || Boolean(letterBox?.value.trim());
  if (!letter && request.letter) {
    if (letterUpload && request.letter.file) {
      letter = attach(letterUpload, request.letter.file);
    }
    if (!letter && letterBox && request.letter.text) {
      setValue(letterBox, request.letter.text);
      letter = true;
    }
  }

  const groups = new Set<string>();
  const requiredLeft = Array.from(
    doc.querySelectorAll<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >(
      'input[required], textarea[required], select[required], [aria-required="true"]',
    ),
  ).filter((el) => {
    if (!('value' in el) || !visible(el)) return false;
    if (el instanceof HTMLInputElement) {
      if (el.type === 'file') return !(el.files && el.files.length > 0);
      if (el.type === 'checkbox' || el.type === 'radio') {
        /* A radio group is one question, however many options it has. */
        if (el.name && groups.has(el.name)) return false;
        if (el.name) groups.add(el.name);
        const group = el.name
          ? doc.querySelectorAll<HTMLInputElement>(
              `input[name="${esc(el.name)}"]`,
            )
          : [el];
        return !Array.from(group).some((r) => r.checked);
      }
      if (el.type === 'hidden') return false;
    }
    return !String(el.value ?? '').trim();
  }).length;

  return { fields: filled, upload: attached, letter, requiredLeft };
}
