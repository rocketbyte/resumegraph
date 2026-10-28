import { m } from '../i18n/index.js';
import { IconChecklist } from '@tabler/icons-react';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/EmptyState';
import { PAGE, PAGE_HEAD, PAGE_LEDE, PAGE_TITLE } from '@/components/page';

/**
 * Skills tests — the aptitude, technical and personality tests employers send
 * before an interview. Announced, not built (#145): the section has its place
 * in the menu and says what is coming, and nothing here asks for anything.
 */
export function Assessments() {
  return (
    <div data-slot="page" className={PAGE}>
      <header className={PAGE_HEAD}>
        <div>
          <div className="flex items-center gap-(--space-3)">
            <h1 className={PAGE_TITLE}>{m.nav_assessments()}</h1>
            <Badge variant="secondary">{m.nav_soon()}</Badge>
          </div>
          <p className={PAGE_LEDE}>{m.assess_lede()}</p>
        </div>
      </header>
      <EmptyState as="h2" icon={IconChecklist} title={m.assess_soon_title()}>
        {m.assess_soon()}
      </EmptyState>
    </div>
  );
}
