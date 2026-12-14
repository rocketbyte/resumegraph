import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createTrackerClient } from '../api.js';
import { firebaseSession } from '../auth.js';
import { API_BASE, APP_URL } from '../config.js';
import {
  autofill,
  type AutofillReport,
  type AutofillRequest,
} from '../filler.js';
import { t } from '../i18n.js';
import { FAILED_KEY, READY_RUN_KEY, type FailedAction } from '../menu.js';
import { readPosting, type RawPosting } from '../reader.js';
import { Popup } from './Popup.js';
import './popup.css';

/* The page on the tab the candidate clicked on — the only page ever read. */
async function readTab(): Promise<RawPosting | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !/^https?:/.test(tab.url ?? '')) return null;
  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: readPosting,
    });
    return (result?.result as RawPosting | undefined) ?? null;
  } catch {
    /* The browser's own pages and the Web Store cannot be scripted. */
    return null;
  }
}

/* The same tab, and only on the candidate's click: detect reads, fill writes (#171). */
async function autofillTab(
  request: AutofillRequest,
): Promise<AutofillReport | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !/^https?:/.test(tab.url ?? '')) return null;
  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: autofill,
      args: [request],
    });
    return (result?.result as AutofillReport | undefined) ?? null;
  } catch {
    return null;
  }
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <Popup
      signedIn={async () => {
        const user = await firebaseSession.current();
        return user ? { email: user.email } : null;
      }}
      signOut={() => firebaseSession.signOut()}
      client={createTrackerClient(API_BASE, () => firebaseSession.idToken())}
      readTab={readTab}
      autofill={autofillTab}
      openTab={(url) => void chrome.tabs.create({ url })}
      takeReady={async () => {
        const got = await chrome.storage.session.get(READY_RUN_KEY);
        const runId = got[READY_RUN_KEY];
        if (typeof runId !== 'string') return null;
        await chrome.storage.session.remove(READY_RUN_KEY);
        /* Seen: the icon's check has done its job. */
        void chrome.action.setBadgeText({ text: '' });
        void chrome.action.setTitle({ title: t('actionTitle') });
        return runId;
      }}
      takeFailure={async () => {
        const got = await chrome.storage.session.get(FAILED_KEY);
        const failed = got[FAILED_KEY] as FailedAction | undefined;
        if (!failed) return null;
        /* Seen: the icon's "!" has done its job; the record stays for a retry. */
        void chrome.action.setBadgeText({ text: '' });
        void chrome.action.setTitle({ title: t('actionTitle') });
        return failed.action;
      }}
      retryFailure={() => void chrome.runtime.sendMessage({ type: 'rg.retry' })}
      forgetFailure={() => void chrome.storage.session.remove(FAILED_KEY)}
      download={(fileName, base64) => {
        /* A link with `download`, from the popup's own page: no permission. */
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const url = URL.createObjectURL(
          new Blob([bytes], { type: 'application/pdf' }),
        );
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      }}
      appUrl={APP_URL}
      extensionId={chrome.runtime.id}
    />
  </StrictMode>,
);
