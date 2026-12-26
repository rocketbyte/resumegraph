import {
  DAILY_SAFETY_LIMITS,
  PLANS,
  TEMPLATES,
  planHasGrant,
  unlimitedWork,
  type MeteredOperation,
  type Rule,
  type BillingTerm,
  type DensityId,
  type InkId,
  type PlanId,
  type TemplateId,
  type ThemeId,
  type Purchase,
} from '@resumegraph/core';
import { m } from '../paraglide/messages.js';
import { getLocale } from '../paraglide/runtime.js';

/*
 * Text that `libs/core` owns, in the reader's language.
 *
 * Core stays English: the marketing site and the model read it, and it is the
 * product's statement of what each plan includes. The app never prints it
 * directly — it looks the words up here by the stable key core already has
 * (plan id, line position, billing term), so a Spanish reader sees Spanish and
 * core is never forked. `core-text.spec.ts` holds the English messages to
 * core's own words, so the two cannot drift.
 */

type Line = () => string;
type Catalog = PlanId | 'credits';

/*
 * Allowance lines take their number from the catalog, so the figure the meter
 * enforces is the figure every locale prints.
 */
const INCLUDES: Record<Catalog, readonly Line[]> = {
  free: [
    () => m.plan_free_include_1({ count: PLANS.free.limit }),
    m.plan_free_include_2,
    m.plan_free_include_3,
    m.plan_free_include_4,
    m.plan_free_include_5,
    () => m.plan_free_include_6({ count: PLANS.free.translations }),
    m.plan_free_include_7,
    m.plan_free_include_8,
    () => m.plan_free_include_9({ count: PLANS.free.assessments }),
  ],
  starter: [
    () => m.plan_starter_include_1({ count: PLANS.starter.limit }),
    m.plan_starter_include_2,
    m.plan_starter_include_3,
    m.plan_starter_include_4,
    m.plan_starter_include_5,
    () => m.plan_starter_include_6({ count: PLANS.starter.translations }),
    m.plan_starter_include_7,
    m.plan_starter_include_8,
    m.plan_starter_include_9,
    m.plan_starter_include_10,
  ],
  pro: [
    () => m.plan_pro_include_1({ count: PLANS.pro.limit }),
    m.plan_pro_include_2,
    m.plan_pro_include_3,
    m.plan_pro_include_4,
    m.plan_pro_include_5,
    m.plan_pro_include_6,
    m.plan_pro_include_7,
    m.plan_pro_include_8,
    m.plan_pro_include_9,
    m.plan_pro_include_10,
    m.plan_pro_include_11,
    m.plan_pro_include_12,
  ],
  credits: [
    m.plan_credits_include_1,
    m.plan_credits_include_2,
    m.plan_credits_include_3,
  ],
};

const TAGLINES: Record<Catalog, Line> = {
  free: m.plan_free_tagline,
  starter: m.plan_starter_tagline,
  pro: m.plan_pro_tagline,
  credits: m.plan_credits_tagline,
};

const TERMS: Record<BillingTerm, Line> = {
  monthly: m.term_monthly,
  quarterly: m.term_quarterly,
  annual: m.term_annual,
};

const ADVERBS: Record<BillingTerm, Line> = {
  monthly: m.term_adverb_monthly,
  quarterly: m.term_adverb_quarterly,
  annual: m.term_adverb_annual,
};

/*
 * The knowledge-base rules the interview shows the candidate as tips. The rest
 * are instructions to the model and never reach the screen.
 */
const RULE_TIPS: Partial<Record<string, Line>> = {
  'quantified-bullets': m.kb_quantified_bullets,
  'scope-over-adjectives': m.kb_scope_over_adjectives,
};

/** A knowledge-base rule, as the candidate reads it. */
export function ruleStatement(rule: Pick<Rule, 'id' | 'statement'>): string {
  return RULE_TIPS[rule.id]?.() ?? rule.statement;
}

/** What a plan (or on-demand credits) includes, line by line. */
export function planIncludes(plan: Catalog): string[] {
  return INCLUDES[plan].map((line) => line());
}

/**
 * Some of a plan's lines — all of them, or only what it adds over the plan
 * below — in the reader's language. Matched by position in core's list, so a
 * line core no longer carries passes through unchanged rather than vanishing.
 */
export function planIncludesLines(
  plan: PlanId,
  lines: readonly string[],
): string[] {
  const english: readonly string[] = PLANS[plan].includes;
  return lines.map((line) => {
    const at = english.indexOf(line);
    return at >= 0 && INCLUDES[plan][at] ? INCLUDES[plan][at]() : line;
  });
}

/** Who the plan suits. */
export function planTagline(plan: Catalog): string {
  return TAGLINES[plan]();
}

/* In the order Pro's card lists them. */
const UNLIMITED: readonly [MeteredOperation, Line][] = [
  ['cover_letter', m.plan_unlimited_cover_letter],
  ['translation', m.plan_unlimited_translation],
  ['source_addition', m.plan_unlimited_source_addition],
  ['assessment', m.plan_unlimited_assessment],
];

/**
 * What a plan includes without a monthly limit, as one phrase: "cover letters,
 * translations and downloads". Null on a plan that counts everything.
 */
export function unlimitedList(plan: PlanId): string | null {
  const unlimited = unlimitedWork(plan);
  const work = UNLIMITED.filter(([op]) => unlimited.includes(op)).map(
    ([, name]) => name(),
  );
  if (work.length === 0) return null;
  if (planHasGrant(plan, 'template_export'))
    work.push(m.plan_unlimited_download());
  // British English only for its list style: no comma before the "and", as the
  // rest of the copy is written.
  const locale = getLocale() === 'en' ? 'en-GB' : getLocale();
  return new Intl.ListFormat(locale).format(work);
}

/** What "unlimited" means, for a plan that says it; null for one that does not. */
export function unlimitedNote(plan: PlanId): string | null {
  return unlimitedWork(plan).length > 0
    ? m.plan_unlimited_note(DAILY_SAFETY_LIMITS)
    : null;
}

/** The one-time purchase's name: "Pay as you go", "Pago por uso". */
export function creditsName(): string {
  return m.plan_credits_name();
}

/** What one on-demand credit buys. */
export function creditGrants(): string {
  return m.plan_credits_grants();
}

/** "monthly", "trimestral". */
export function billingTermName(term: BillingTerm): string {
  return TERMS[term]();
}

/** How often a term bills: "billed {annually}", "se factura {anualmente}". */
export function billingTermAdverb(term: BillingTerm): string {
  return ADVERBS[term]();
}

/** The plans' billing cadence word ("month", "mes"). */
export function cadenceName(): string {
  return m.cadence_month();
}

/** A purchase as the history lists it. */
export function purchaseLabel(item: Purchase['item']): string {
  if (item.kind === 'credits')
    return m.purchase_credits({ count: item.quantity });
  const plan = PLANS[item.plan].name;
  return item.term
    ? m.purchase_subscription_term({ plan, term: billingTermName(item.term) })
    : m.purchase_subscription({ plan });
}

/** `2295` → `$22.95` / `22,95 US$`. Whole amounts stay whole. */
export function formatMoney(cents: number, currency = 'USD'): string {
  return new Intl.NumberFormat(getLocale(), {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

const TEMPLATE_DESCRIPTIONS: Record<TemplateId, Line> = {
  harvard: m.tpl_desc_harvard,
  ivy: m.tpl_desc_ivy,
  classic: m.tpl_desc_classic,
  compact: m.tpl_desc_compact,
  timeline: m.tpl_desc_timeline,
  modern: m.tpl_desc_modern,
  stylish: m.tpl_desc_stylish,
  creative: m.tpl_desc_creative,
  contemporary: m.tpl_desc_contemporary,
  'double-column': m.tpl_desc_double_column,
  'double-column-logos': m.tpl_desc_double_column_logos,
  elegant: m.tpl_desc_elegant,
  'elegant-logos': m.tpl_desc_elegant_logos,
  polished: m.tpl_desc_polished,
  executive: m.tpl_desc_executive,
  meridian: m.tpl_desc_meridian,
  cobalt: m.tpl_desc_cobalt,
  crimson: m.tpl_desc_crimson,
  engineer: m.tpl_desc_engineer,
  split: m.tpl_desc_split,
  academic: m.tpl_desc_academic,
  alta: m.tpl_desc_alta,
  prism: m.tpl_desc_prism,
  hipster: m.tpl_desc_hipster,
  scholar: m.tpl_desc_scholar,
  portrait: m.tpl_desc_portrait,
  curve: m.tpl_desc_curve,
  ledger: m.tpl_desc_ledger,
  terminal: m.tpl_desc_terminal,
  poster: m.tpl_desc_poster,
  tiles: m.tpl_desc_tiles,
  regent: m.tpl_desc_regent,
  gazette: m.tpl_desc_gazette,
  sandstone: m.tpl_desc_sandstone,
  clinic: m.tpl_desc_clinic,
  'index-grid': m.tpl_desc_index_grid,
  facet: m.tpl_desc_facet,
  nord: m.tpl_desc_nord,
  atelier: m.tpl_desc_atelier,
  blueprint: m.tpl_desc_blueprint,
  ribbon: m.tpl_desc_ribbon,
  keystone: m.tpl_desc_keystone,
  marker: m.tpl_desc_marker,
  plate: m.tpl_desc_plate,
  aurora: m.tpl_desc_aurora,
  forge: m.tpl_desc_forge,
  bistro: m.tpl_desc_bistro,
  matrix: m.tpl_desc_matrix,
  campus: m.tpl_desc_campus,
  civic: m.tpl_desc_civic,
  duo: m.tpl_desc_duo,
  frame: m.tpl_desc_frame,
  halo: m.tpl_desc_halo,
  reel: m.tpl_desc_reel,
  fern: m.tpl_desc_fern,
  balance: m.tpl_desc_balance,
  passport: m.tpl_desc_passport,
  block: m.tpl_desc_block,
  lab: m.tpl_desc_lab,
  haven: m.tpl_desc_haven,
  fold: m.tpl_desc_fold,
};

/*
 * What a screener sees, per template. Core keys these lines by nothing but
 * their English, so they are looked up by it: each message's English is the
 * line it translates, and `core-text.spec.ts` fails the day core adds or
 * rewords one without a translation here.
 */
const ATS_LINES: readonly Line[] = [
  m.tpl_ats_1,
  m.tpl_ats_2,
  m.tpl_ats_3,
  m.tpl_ats_4,
  m.tpl_ats_5,
  m.tpl_ats_6,
  m.tpl_ats_7,
  m.tpl_ats_8,
  m.tpl_ats_9,
  m.tpl_ats_10,
  m.tpl_ats_11,
  m.tpl_ats_12,
  m.tpl_ats_13,
  m.tpl_ats_14,
  m.tpl_ats_15,
  m.tpl_ats_16,
  m.tpl_ats_17,
  m.tpl_ats_18,
  m.tpl_ats_19,
  m.tpl_ats_20,
  m.tpl_ats_21,
  m.tpl_ats_22,
  m.tpl_ats_23,
  m.tpl_ats_24,
  m.tpl_ats_25,
  m.tpl_ats_26,
  m.tpl_ats_27,
  m.tpl_ats_28,
  m.tpl_ats_29,
  m.tpl_ats_30,
  m.tpl_ats_31,
  m.tpl_ats_32,
  m.tpl_ats_33,
  m.tpl_ats_34,
  m.tpl_ats_35,
  m.tpl_ats_36,
  m.tpl_ats_37,
  m.tpl_ats_38,
  m.tpl_ats_39,
  m.tpl_ats_40,
  m.tpl_ats_41,
  m.tpl_ats_42,
  m.tpl_ats_43,
  m.tpl_ats_44,
  m.tpl_ats_45,
  m.tpl_ats_46,
  m.tpl_ats_47,
  m.tpl_ats_48,
  m.tpl_ats_49,
  m.tpl_ats_50,
  m.tpl_ats_51,
  m.tpl_ats_52,
  m.tpl_ats_53,
  m.tpl_ats_54,
  m.tpl_ats_55,
  m.tpl_ats_56,
  m.tpl_ats_57,
  m.tpl_ats_58,
  m.tpl_ats_59,
  m.tpl_ats_60,
  m.tpl_ats_61,
  m.tpl_ats_62,
  m.tpl_ats_63,
  m.tpl_ats_64,
  m.tpl_ats_65,
  m.tpl_ats_66,
  m.tpl_ats_67,
  m.tpl_ats_68,
  m.tpl_ats_69,
  m.tpl_ats_70,
  m.tpl_ats_71,
  m.tpl_ats_72,
  m.tpl_ats_73,
  m.tpl_ats_74,
  m.tpl_ats_75,
  m.tpl_ats_76,
  m.tpl_ats_77,
  m.tpl_ats_78,
  m.tpl_ats_79,
  m.tpl_ats_80,
  m.tpl_ats_81,
  m.tpl_ats_82,
  m.tpl_ats_83,
  m.tpl_ats_84,
  m.tpl_ats_85,
  m.tpl_ats_86,
  m.tpl_ats_87,
  m.tpl_ats_88,
  m.tpl_ats_89,
  m.tpl_ats_90,
  m.tpl_ats_91,
  m.tpl_ats_92,
  m.tpl_ats_93,
  m.tpl_ats_94,
  m.tpl_ats_95,
  m.tpl_ats_96,
  m.tpl_ats_97,
  m.tpl_ats_98,
  m.tpl_ats_99,
  m.tpl_ats_100,
  m.tpl_ats_101,
  m.tpl_ats_102,
  m.tpl_ats_103,
  m.tpl_ats_104,
  m.tpl_ats_105,
  m.tpl_ats_106,
  m.tpl_ats_107,
  m.tpl_ats_108,
  m.tpl_ats_109,
  m.tpl_ats_110,
  m.tpl_ats_111,
  m.tpl_ats_112,
];

let atsByEnglish: Map<string, Line> | null = null;

/**
 * A template's description. The API may serve its own words for a template;
 * only core's own description has a translation, so anything else is shown as
 * served.
 */
export function templateDescription(id: TemplateId, served: string): string {
  if (served !== TEMPLATES[id]?.description) return served;
  return TEMPLATE_DESCRIPTIONS[id]();
}

/** One of a template's "what a screener sees" lines. */
export function templateAtsLine(line: string): string {
  atsByEnglish ??= new Map(
    ATS_LINES.map((message) => [
      (message as (i: object, o: { locale: 'en' }) => string)(
        {},
        { locale: 'en' },
      ),
      message,
    ]),
  );
  return atsByEnglish.get(line)?.() ?? line;
}

const THEME_NAMES: Record<ThemeId, readonly [Line, Line]> = {
  classic: [m.theme_classic, m.theme_classic_desc],
  modern: [m.theme_modern, m.theme_modern_desc],
  compact: [m.theme_compact, m.theme_compact_desc],
  academic: [m.theme_academic, m.theme_academic_desc],
  minimal: [m.theme_minimal, m.theme_minimal_desc],
  corporate: [m.theme_corporate, m.theme_corporate_desc],
  tech: [m.theme_tech, m.theme_tech_desc],
  boardroom: [m.theme_boardroom, m.theme_boardroom_desc],
  editorial: [m.theme_editorial, m.theme_editorial_desc],
  creative: [m.theme_creative, m.theme_creative_desc],
  fresh: [m.theme_fresh, m.theme_fresh_desc],
  latex: [m.theme_latex, m.theme_latex_desc],
};

/** A base theme's name and description. */
export function themeText(id: ThemeId): { name: string; description: string } {
  const [name, description] = THEME_NAMES[id];
  return { name: name(), description: description() };
}

const DENSITY_NAMES: Record<DensityId, Line> = {
  tight: m.density_tight,
  normal: m.density_normal,
  roomy: m.density_roomy,
};

/** A line-spacing setting's name. */
export function densityName(id: DensityId): string {
  return DENSITY_NAMES[id]();
}

const INK_NAMES: Record<InkId, Line> = {
  ink: m.ink_ink,
  slate: m.ink_slate,
  navy: m.ink_navy,
  maroon: m.ink_maroon,
  forest: m.ink_forest,
  grey: m.ink_grey,
  charcoal: m.ink_charcoal,
  cobalt: m.ink_cobalt,
  indigo: m.ink_indigo,
  teal: m.ink_teal,
  olive: m.ink_olive,
  plum: m.ink_plum,
  rust: m.ink_rust,
  brown: m.ink_brown,
};

/** An ink colour's name. */
export function inkName(id: InkId): string {
  return INK_NAMES[id]();
}
