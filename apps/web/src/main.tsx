// First, before React renders — a crash during the first paint is still a crash
// worth reporting, and `fetch` must be instrumented before the app calls it.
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
import { validateWithoutEval } from '@resumegraph/core';
import { installStaleDeployReload } from './app/staleDeploy';

initTelemetry();

/*
 * Before anything is validated: zod's eval probe would file a CSP violation on
 * every page load (the policy has no 'unsafe-eval', rightly).
 */
validateWithoutEval();

// A tab open across a deploy loads the new build instead of failing a screen.
installStaleDeployReload();

// Before the (deferred) analytics tracker runs, so its first page view is
// already cleaned of ids and private query parameters.
installAnalyticsFilter();

// The language is known before the first paint: the one a link from the
// marketing site names (`?lang=`), else this device's choice, else the
// browser's, else English — so assistive technology and hyphenation start in it.
adoptUrlLocale();
applyDocumentLanguage();

// Sync data-theme with the resolved preference and start OS tracking when in
// "system" mode (the pre-paint boot in index.html set the initial value).
themeController.init();

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement,
);

root.render(
  <StrictMode>
    {/*
      A rendering error that escapes the tree unmounts React and leaves a blank
      page — the user's entire experience of the failure, and previously our only
      record of it too. The boundary reports it and offers a way back.
    */}
    <Sentry.ErrorBoundary
      fallback={({ resetError }) => <AppCrash onRetry={resetError} />}
    >
      <AppRoot />
    </Sentry.ErrorBoundary>
  </StrictMode>,
);
