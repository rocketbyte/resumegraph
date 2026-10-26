import { StrictMode } from 'react';
import * as ReactDOM from 'react-dom/client';
import type { PublicResumeView } from '@resumegraph/core';
import { adoptUrlLocale, applyDocumentLanguage } from '../i18n';
import '../styles.css';
import '@resumekit/react/document.css';
import { themeController } from '@/lib/theme';
import { SharePage } from './SharePage';

export function render(
  linkId: string,
  first: Promise<PublicResumeView | null>,
): void {
  adoptUrlLocale();
  applyDocumentLanguage();
  themeController.init();
  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <StrictMode>
      <SharePage linkId={linkId} initial={first} />
    </StrictMode>,
  );
}
