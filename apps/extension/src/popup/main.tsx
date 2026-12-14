import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { firebaseSession } from '../auth.js';
import { config } from '../config.js';
import { autofill } from '../filler.js';
import { t } from '../i18n.js';
import { FAILED_KEY, READY_RUN_KEY, type FailedAction } from '../menu.js';
import { readPosting } from '../reader.js';
import { trackerClient } from '../session-client.js';
import { Popup } from './Popup.js';
import './popup.css';

/**
 * Runs one of our functions in the active tab — the only page ever touched,
 * and only when the candidate opened the popup on it. Null where a page cannot
 * be scripted (the browser's own pages, the Web Store).
 */
async function inActiveTab<Args extends unknown[], Result>(
  func: (...args: Args) => Result,
  ...args: Args
): Promise<Awaited<Result> | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !/^https?:/.test(tab.url ?? '')) return null;
  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func,
      args,
    });
    return (result?.result as Awaited<Result> | undefined) ?? null;
  } catch {
    return null;
  }
}

/* The popup is open: the icon's mark has done its job. */
function clearMark() {
  void chrome.action.setBadgeText({ text: '' });
  void chrome.action.setTitle({ title: t('actionTitle') });
}

function download(fileName: string, base64: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(
    new Blob([bytes], { type: 'application/pdf' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <Popup
      signedIn={async () => {
        const user = await firebaseSession.current();
        return user ? { email: user.email } : null;
      }}
      signOut={() => firebaseSession.signOut()}
      client={trackerClient()}
      readTab={() => inActiveTab(readPosting)}
      autofill={(request) => inActiveTab(autofill, request)}
      openTab={(url) => void chrome.tabs.create({ url })}
      takeReady={async () => {
        const got = await chrome.storage.session.get(READY_RUN_KEY);
        const runId = got[READY_RUN_KEY];
        if (typeof runId !== 'string') return null;
        await chrome.storage.session.remove(READY_RUN_KEY);
        clearMark();
        return runId;
      }}
      takeFailure={async () => {
        const got = await chrome.storage.session.get(FAILED_KEY);
        const failed = got[FAILED_KEY] as FailedAction | undefined;
        if (!failed) return null;
        clearMark();
        return {
          action: failed.action,
          reason: failed.reason ?? 'error',
          ...(failed.applicationId && { applicationId: failed.applicationId }),
        };
      }}
      retryFailure={() => void chrome.runtime.sendMessage({ type: 'rg.retry' })}
      forgetFailure={() => void chrome.storage.session.remove(FAILED_KEY)}
      download={download}
      appUrl={config.appUrl}
      extensionId={chrome.runtime.id}
    />
  </StrictMode>,
);
