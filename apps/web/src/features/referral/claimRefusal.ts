import { m } from '../../i18n/index.js';

/** What a refused referral claim says, in the reader's language (#160). */
export function claimRefusalText(code: string): string {
  switch (code) {
    case 'code_expired':
      return m.ref_err_expired();
    case 'own_code':
      return m.ref_err_own();
    case 'already_referred':
      return m.ref_err_already_referred();
    case 'has_subscription':
    case 'paid_plan': // the code's name before #160 was revised; kept for a stale API
      return m.ref_err_has_subscription();
    case 'unknown_code':
      return m.ref_err_unknown();
    default:
      return m.ref_err_invalid();
  }
}
