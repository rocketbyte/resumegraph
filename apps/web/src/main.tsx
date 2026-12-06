import { initTelemetry } from './instrument';
import { StrictMode } from 'react';
import * as ReactDOM from 'react-dom/client';
import * as Sentry from '@sentry/react';
import AppRoot from './app/AppRoot';
import { AppCrash } from './app/AppCrash';
import { adoptUrlLocale, applyDocumentLanguage } from './i18n';
import { installAnalyticsFilter } from './analytics';
import './styles.css';
import { themeController } from '@/lib/theme';
import { installStaleDeployReload } from './app/staleDeploy';

// Before rendering, so a crash during the first paint is reported.
initTelemetry();
installStaleDeployReload();
// Before the deferred analytics tracker sends its first page view.
installAnalyticsFilter();
adoptUrlLocale();
applyDocumentLanguage();
themeController.init();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <Sentry.ErrorBoundary
      fallback={({ resetError }) => <AppCrash onRetry={resetError} />}
    >
      <AppRoot />
    </Sentry.ErrorBoundary>
  </StrictMode>,
);
