import { ExtensionConnectMessageSchema } from '@resumegraph/core';
import { createTrackerClient } from './api.js';
import { CONNECT_TOKEN_KEY } from './auth-handoff.js';
import { firebaseSession } from './auth.js';
import { API_BASE, APP_ORIGIN, APP_URL } from './config.js';
import { t } from './i18n.js';
import { MENU, READY_RUN_KEY, runMenuAction } from './menu.js';
import { readPosting, type RawPosting } from './reader.js';

/**
 * The one door into the extension from the web: the app's connect page hands
 * over a sign-in token (#141). Accepted only from the app's own origin — the
 * manifest's `externally_connectable` already limits who can call, and this
 * checks again rather than trusting the configuration alone — and only in the
 * shape both ends agreed on. The token waits in session storage, which pages
 * and content scripts cannot read, until the popup exchanges it for a session.
 */
chrome.runtime.onMessageExternal.addListener((message, sender, respond) => {
  if (sender.origin !== APP_ORIGIN) {
    respond({ ok: false });
    return false;
  }
  const parsed = ExtensionConnectMessageSchema.safeParse(message);
  if (!parsed.success) {
    respond({ ok: false });
    return false;
  }
  void chrome.storage.session
    .set({ [CONNECT_TOKEN_KEY]: parsed.data.token })
    .then(() => respond({ ok: true }));
  return true; // answered asynchronously
});

/*
 * Right-click on selected text (#171): save the job, or tailor a resume to it.
 * The menu exists only on a selection; picking an item is the click that grants
 * this tab to the extension (`activeTab`), and the only moment it reads it.
 */
chrome.runtime.onInstalled.addListener(() => {
  /*
   * One parent, named for the brand: with two items of its own, Chrome would
   * group them under the extension's full store name instead. Tailoring, the
   * point of the product, comes first and says what it costs.
   */
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU.root,
      title: 'Resume Graph',
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: MENU.tailor,
      parentId: MENU.root,
      title: t('menuTailor'),
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: MENU.save,
      parentId: MENU.root,
      title: t('menuSave'),
      contexts: ['selection'],
    });
  });
});

const BADGE = {
  busy: { text: '…', color: '#245da5' },
  done: { text: '✓', color: '#16794a' },
  failed: { text: '!', color: '#b42318' },
} as const;

/**
 * The icon's mark, on every tab: the candidate has usually moved on by the time
 * a resume is written. "Working" stays until it is replaced; a check stays
 * until the popup is opened (it shows the new resume first), and a failure
 * clears itself after a while.
 */
function mark(state: keyof typeof BADGE | null) {
  void chrome.action.setBadgeText({ text: state ? BADGE[state].text : '' });
  if (state) {
    void chrome.action.setBadgeBackgroundColor({ color: BADGE[state].color });
  }
  void chrome.action.setTitle({
    title: state === 'done' ? t('readyTitle') : t('actionTitle'),
  });
  if (state === 'failed') {
    setTimeout(() => void chrome.action.setBadgeText({ text: '' }), 15_000);
  }
}

/**
 * A service worker may be stopped after 30 idle seconds; a resume takes about
 * a minute. A trivial extension call every 20 seconds keeps it awake while the
 * request is out — and only then. If it is stopped anyway, the resume is still
 * written on the server: the app's notice and the popup's list show it.
 */
async function keepAwake<T>(work: Promise<T>): Promise<T> {
  const timer = setInterval(
    () => void chrome.runtime.getPlatformInfo(),
    20_000,
  );
  try {
    return await work;
  } finally {
    clearInterval(timer);
  }
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const action = info.menuItemId;
  if (action !== MENU.tailor && action !== MENU.save) return;
  if (!tab?.id || !/^https?:/.test(tab.url ?? '')) return;
  const tabId = tab.id;
  void keepAwake(
    runMenuAction(
      action,
      info.selectionText ?? '',
      tab.url ?? '',
      tab.title ?? '',
      {
        client: createTrackerClient(API_BASE, () => firebaseSession.idToken()),
        signedIn: async () => Boolean(await firebaseSession.current()),
        readTab: async () => {
          try {
            const [result] = await chrome.scripting.executeScript({
              target: { tabId },
              func: readPosting,
            });
            return (result?.result as RawPosting | undefined) ?? null;
          } catch {
            return null;
          }
        },
        openTab: (url) =>
          void chrome.tabs.create({ url, index: tab.index + 1 }),
        mark,
        ready: (runId) =>
          chrome.storage.session.set({ [READY_RUN_KEY]: runId }),
        sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
        appUrl: APP_URL,
        extensionId: chrome.runtime.id,
      },
    ),
  );
});
