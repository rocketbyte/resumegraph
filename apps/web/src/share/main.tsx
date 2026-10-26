/*
 * The public page for a shared resume (`public-resume-link`, #142): a second
 * entry of the app, so a recruiter downloads the template and nothing else —
 * no sign-in SDK, no shell, no router, no editor, no telemetry.
 */
import { StrictMode } from 'react';
import * as ReactDOM from 'react-dom/client';
import { adoptUrlLocale, applyDocumentLanguage } from '../i18n';
import '../styles.css';
import '@resumekit/react/document.css';
import { themeController } from '@/lib/theme';
import { SharePage } from './SharePage';

adoptUrlLocale();
applyDocumentLanguage();
themeController.init();

/* `/r/{link_id}`: the last segment of the path, whatever the host prefixes. */
const linkId = window.location.pathname.split('/').filter(Boolean).at(-1) ?? '';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <SharePage linkId={linkId} />
  </StrictMode>,
);
