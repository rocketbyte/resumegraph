import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createTrackerClient } from '../api.js';
import { firebaseSession } from '../auth.js';
import { API_BASE, APP_URL } from '../config.js';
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
      openTab={(url) => void chrome.tabs.create({ url })}
      appUrl={APP_URL}
      extensionId={chrome.runtime.id}
    />
  </StrictMode>,
);
