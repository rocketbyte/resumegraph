import { z } from 'zod';
import { LocaleSchema } from '@resumekit/schema';
import { ResumeObjectSchema, type ResumeObject } from '@resumekit/schema';
import { RESUME_SECTIONS } from '@resumekit/schema';
import { isPresentDate, PRESENT_WORDS } from '@resumekit/schema';

/**
 * Translating a resume (`resume-translation`, #100).
 *
 * Everything here is pure: which text a resume has to translate, how a
 * translation is written back, what can be reused from earlier translations,
 * and whether a stored version still matches the resume it was made from. The
 * model call lives in `libs/agents`, storage behind `ResumeVersionStore`.
 */

/* ------------------------------------------------------------------ *
 * Languages
 * ------------------------------------------------------------------ */

/**
 * The languages a resume can be translated to, by their own names.
 *
 * Left-to-right scripts only: every template lays out left to right, and a
 * right-to-left resume needs template work before it is worth offering.
 */
export const TRANSLATION_LANGUAGES = [
  { code: 'en', name: 'English', english: 'English' },
  { code: 'es', name: 'Español', english: 'Spanish' },
  { code: 'fr', name: 'Français', english: 'French' },
  { code: 'de', name: 'Deutsch', english: 'German' },
  { code: 'pt', name: 'Português', english: 'Portuguese' },
  { code: 'it', name: 'Italiano', english: 'Italian' },
  { code: 'nl', name: 'Nederlands', english: 'Dutch' },
  { code: 'pl', name: 'Polski', english: 'Polish' },
  { code: 'ro', name: 'Română', english: 'Romanian' },
  { code: 'ru', name: 'Русский', english: 'Russian' },
  { code: 'uk', name: 'Українська', english: 'Ukrainian' },
  { code: 'tr', name: 'Türkçe', english: 'Turkish' },
  { code: 'sv', name: 'Svenska', english: 'Swedish' },
  { code: 'zh', name: '中文（简体）', english: 'Chinese (Simplified)' },
  { code: 'ja', name: '日本語', english: 'Japanese' },
  { code: 'ko', name: '한국어', english: 'Korean' },
  { code: 'hi', name: 'हिन्दी', english: 'Hindi' },
  { code: 'id', name: 'Bahasa Indonesia', english: 'Indonesian' },
] as const;

export const LANGUAGE_CODES = TRANSLATION_LANGUAGES.map((l) => l.code) as [
  (typeof TRANSLATION_LANGUAGES)[number]['code'],
  ...(typeof TRANSLATION_LANGUAGES)[number]['code'][],
];
export const LanguageCodeSchema = z.enum(LANGUAGE_CODES);
export type LanguageCode = z.infer<typeof LanguageCodeSchema>;

export function languageName(code: LanguageCode): string {
  return TRANSLATION_LANGUAGES.find((l) => l.code === code)?.name ?? code;
}

export function languageEnglishName(code: LanguageCode): string {
  return TRANSLATION_LANGUAGES.find((l) => l.code === code)?.english ?? code;
}

/**
 * Whether the templates print their own labels in this language.
 *
 * Where they do, the presentation's `language` is set and the template's
 * catalog names the sections. Where they do not, the default section names are
 * translated as content and written into `section_headings`.
 */
export function hasTemplateCatalog(code: LanguageCode): boolean {
  return LocaleSchema.safeParse(code).success;
}

/* ------------------------------------------------------------------ *
 * What a resume has to translate
 * ------------------------------------------------------------------ */

/**
 * The English each section prints by default, as the template catalog names
 * it. Translated as content for a language the templates have no catalog for.
 */
export const DEFAULT_SECTION_HEADINGS: Record<
  (typeof RESUME_SECTIONS)[number],
  string
> = {
  summary: 'Summary',
  skills: 'Skills',
  experience: 'Experience',
  education: 'Education',
  certifications: 'Certifications',
  achievements: 'Achievements',
  courses: 'Courses',
  passions: 'Passions',
  languages: 'Languages',
};

/** One piece of text and where it lives, as a dotted path. */
export interface TextField {
  path: string;
  text: string;
}

/**
 * Every piece of text in a resume worth translating, with its path.
 *
 * Deliberately NOT: the name, email, phone, URLs, employers, schools, dates,
 * technologies or ids. They are facts, and a fact that never leaves the resume
 * cannot come back changed.
 */
export function translatableText(
  resume: ResumeObject,
  options: { defaultHeadings?: boolean } = {},
): TextField[] {
  const fields: TextField[] = [];
  const add = (path: string, text: string | undefined) => {
    if (text && text.trim()) fields.push({ path, text });
  };

  add('headline', resume.headline);
  add('summary', resume.summary);
  add('contact.location', resume.contact.location);
  resume.links.forEach((l, i) => add(`links.${i}.label`, l.label));
  resume.experience.forEach((e, i) => {
    add(`experience.${i}.title`, e.title);
    add(`experience.${i}.location`, e.location);
    e.bullets.forEach((b, j) => add(`experience.${i}.bullets.${j}`, b));
  });
  resume.skills.forEach((g, i) => {
    add(`skills.${i}.category`, g.category);
    g.items.forEach((item, j) => add(`skills.${i}.items.${j}`, item));
  });
  resume.education.forEach((e, i) => {
    add(`education.${i}.degree`, e.degree);
    add(`education.${i}.field`, e.field);
    add(`education.${i}.location`, e.location);
  });
  resume.certifications.forEach((c, i) => add(`certifications.${i}`, c));
  for (const section of ['achievements', 'courses', 'passions'] as const) {
    resume[section].forEach((entry, i) => {
      add(`${section}.${i}.title`, entry.title);
      add(`${section}.${i}.description`, entry.description);
    });
  }
  resume.languages.forEach((l, i) => add(`languages.${i}.name`, l.name));
  resume.custom_sections.forEach((s, i) => {
    add(`custom_sections.${i}.heading`, s.heading);
    s.entries.forEach((e, j) => {
      add(`custom_sections.${i}.entries.${j}.title`, e.title);
      add(`custom_sections.${i}.entries.${j}.detail`, e.detail);
      e.bullets.forEach((b, k) =>
        add(`custom_sections.${i}.entries.${j}.bullets.${k}`, b),
      );
    });
  });
  for (const id of RESUME_SECTIONS) {
    const renamed = resume.section_headings[id];
    if (renamed?.trim()) add(`section_headings.${id}`, renamed);
    else if (options.defaultHeadings) {
      add(`section_headings.${id}`, DEFAULT_SECTION_HEADINGS[id]);
    }
  }
  return fields;
}

/**
 * The resume with each field's translation written in.
 *
 * Only the paths `translatableText` produced are written, so nothing outside
 * them can change — and the result is re-parsed, so a translation cannot yield
 * a resume the rest of the product refuses.
 */
export function withTranslations(
  resume: ResumeObject,
  translated: ReadonlyMap<string, string>,
): ResumeObject {
  const draft = structuredClone(resume) as unknown as Record<string, unknown>;
  if (
    typeof draft['section_headings'] !== 'object' ||
    !draft['section_headings']
  ) {
    draft['section_headings'] = {};
  }
  for (const [path, text] of translated) {
    const segments = path.split('.');
    const leaf = segments.pop() as string;
    let parent: unknown = draft;
    for (const segment of segments) {
      parent = (parent as Record<string, unknown> | undefined)?.[segment];
    }
    if (parent && typeof parent === 'object') {
      (parent as Record<string, unknown>)[leaf] = text;
    }
  }
  return ResumeObjectSchema.parse(draft);
}

/**
 * The writer's account of its work, which the preview shows beside the resume
 * and so should read in the resume's language.
 */
export const ResumeNotesSchema = z.object({
  changes: z.array(z.string()),
  still_missing: z.array(z.string()),
});
export type ResumeNotes = z.infer<typeof ResumeNotesSchema>;

/** The notes as text to translate, with their paths. */
export function translatableNotes(notes: ResumeNotes): TextField[] {
  const fields: TextField[] = [];
  for (const key of ['changes', 'still_missing'] as const) {
    notes[key].forEach((text, i) => {
      if (text.trim()) fields.push({ path: `${key}.${i}`, text });
    });
  }
  return fields;
}

/** The notes with each translation written in; untranslated text is kept. */
export function withTranslatedNotes(
  notes: ResumeNotes,
  translated: ReadonlyMap<string, string>,
): ResumeNotes {
  const pick = (key: keyof ResumeNotes) =>
    notes[key].map((text, i) => translated.get(`${key}.${i}`) ?? text);
  return { changes: pick('changes'), still_missing: pick('still_missing') };
}

/**
 * The resume with every ongoing role's end date in the target language's word.
 * A date is a fact the model never sees, but "Present" is a word.
 */
export function withPresentIn(
  resume: ResumeObject,
  language: LanguageCode,
): ResumeObject {
  const word = PRESENT_WORDS[language];
  const localize = <T extends { end?: string }>(entry: T): T =>
    isPresentDate(entry.end) ? { ...entry, end: word } : entry;
  return {
    ...resume,
    experience: resume.experience.map(localize),
    education: resume.education.map(localize),
  };
}

/* ------------------------------------------------------------------ *
 * Translation memory
 * ------------------------------------------------------------------ */

/**
 * The pairs a version was produced with: source text → its translation.
 *
 * Objects, not `[source, target]` tuples: Firestore cannot store an array of
 * arrays, and a version that cannot be saved is a translation paid for twice.
 */
export const TranslationPairSchema = z.object({
  source: z.string(),
  target: z.string(),
});
export const TranslationMemorySchema = z.object({
  from: LanguageCodeSchema,
  pairs: z.array(TranslationPairSchema),
});
export type TranslationMemory = z.infer<typeof TranslationMemorySchema>;

/**
 * What can be reused translating from `from` to `to`, source → target.
 *
 * Both directions count. The target version's memory, if it was made FROM this
 * language, maps source to target directly. The source version's memory, if it
 * was made from the TARGET language, maps target to source — so text
 * translated one way and brought back is recognised on the return trip.
 */
export function reusableTranslations(
  from: LanguageCode,
  to: LanguageCode,
  targetMemory: TranslationMemory | undefined,
  sourceMemory: TranslationMemory | undefined,
): Map<string, string> {
  const known = new Map<string, string>();
  if (sourceMemory?.from === to) {
    for (const { source, target } of sourceMemory.pairs) {
      known.set(target, source);
    }
  }
  if (targetMemory?.from === from) {
    for (const { source, target } of targetMemory.pairs) {
      known.set(source, target);
    }
  }
  return known;
}

/** The distinct texts still to translate, in first-seen order. */
export function textsToTranslate(
  fields: readonly TextField[],
  known: ReadonlyMap<string, string>,
): string[] {
  const pending = new Set<string>();
  for (const { text } of fields) {
    if (!known.has(text)) pending.add(text);
  }
  return [...pending];
}

/* ------------------------------------------------------------------ *
 * Versions and lineage
 * ------------------------------------------------------------------ */

/**
 * One language of one resume, kept so switching back to it costs nothing.
 *
 * `lineage` names the content state this version translates. Every version
 * produced from one state shares it; an edit to the main resume starts a new
 * one, which is what makes the others outdated.
 */
export const ResumeVersionSchema = z.object({
  run_id: z.string().min(1),
  owner_id: z.string().min(1),
  language: LanguageCodeSchema,
  resume: ResumeObjectSchema,
  content_hash: z.string().min(1),
  lineage: z.string().min(1),
  memory: TranslationMemorySchema.optional(),
  /** Absent on versions saved before the notes were translated. */
  notes: ResumeNotesSchema.optional(),
  updated_at: z.string().min(1),
});
export type ResumeVersion = z.infer<typeof ResumeVersionSchema>;

/**
 * The lineage the main resume is in now.
 *
 * Unchanged since it was saved as a version: that version's lineage, so every
 * translation of it is still current. Changed, or never saved: its own hash —
 * a new state, of which nothing else is a translation yet.
 */
export function currentLineage(
  contentHash: string,
  saved: Pick<ResumeVersion, 'content_hash' | 'lineage'> | undefined | null,
): string {
  return saved && saved.content_hash === contentHash
    ? saved.lineage
    : contentHash;
}

/** How a language stands against the main resume, for the menu. */
export const LanguageStateSchema = z.enum(['current', 'saved', 'outdated']);
export type LanguageState = z.infer<typeof LanguageStateSchema>;

/** `GET /runs/:id/languages`. */
export const ResumeLanguagesSchema = z.object({
  /** The language the main resume is in, once known. */
  current: LanguageCodeSchema.nullable(),
  versions: z.array(
    z.object({ language: LanguageCodeSchema, state: LanguageStateSchema }),
  ),
});
export type ResumeLanguages = z.infer<typeof ResumeLanguagesSchema>;

/** `POST /runs/:id/language`. */
export const SwitchLanguageRequestSchema = z.object({
  language: LanguageCodeSchema,
});
export type SwitchLanguageRequest = z.infer<typeof SwitchLanguageRequestSchema>;

/**
 * Every stored version's standing against the main resume's lineage.
 */
export function languageStates(
  current: LanguageCode | null,
  lineage: string,
  versions: readonly Pick<ResumeVersion, 'language' | 'lineage'>[],
): ResumeLanguages {
  return {
    current,
    versions: versions.map((v) => ({
      language: v.language,
      state:
        v.language === current
          ? 'current'
          : v.lineage === lineage
            ? 'saved'
            : 'outdated',
    })),
  };
}
