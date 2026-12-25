/**
 * The app's language layer. Messages are typed functions compiled from
 * `apps/web/messages/{locale}.json`; a missing message or a wrong parameter is
 * a type error.
 */
export { m } from '../paraglide/messages.js';
export {
  LOCALE_NAMES,
  adoptAccountLocale,
  adoptUrlLocale,
  applyDocumentLanguage,
  changeLocale,
  hasRememberedLocale,
  locales,
  markLocaleUnsaved,
  useUnsavedLocale,
  useLocale,
  type Locale,
} from './locale.js';
export {
  formatCurrency,
  formatDate,
  formatDateRange,
  formatDay,
  formatNumber,
} from './format.js';
export {
  activeZone,
  deviceZone,
  hasRememberedZone,
  setActiveZone,
  todayKey,
  useActiveZone,
} from './zone.js';
export { rich } from './rich.js';
