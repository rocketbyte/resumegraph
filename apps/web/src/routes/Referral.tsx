import { IconGift } from '@tabler/icons-react';
import { EmptyState } from '@/components/EmptyState';
import { PAGE, PAGE_HEAD, PAGE_LEDE, PAGE_TITLE } from '@/components/page';
import { m } from '../i18n/index.js';

/**
 * The referral page (`menu-referral`, #159): where a member will make their
 * referral code and follow who used it. Only the page for now; generating
 * codes, the discount and the earnings come in their own change.
 */
export function Referral() {
  return (
    <div data-slot="page" className={PAGE}>
      <header className={PAGE_HEAD}>
        <div>
          <h1 className={PAGE_TITLE}>{m.nav_referral()}</h1>
          <p className={PAGE_LEDE}>{m.ref_lede()}</p>
        </div>
      </header>
      <EmptyState icon={IconGift} title={m.ref_soon_title()}>
        {m.ref_soon_text()}
      </EmptyState>
    </div>
  );
}
