import { ExtensionConnectMessageSchema } from '@resumegraph/core';
import { createTrackerClient } from './api.js';
import { CONNECT_TOKEN_KEY } from './auth-handoff.js';
import { firebaseSession } from './auth.js';
import { API_BASE, APP_ORIGIN, APP_URL } from './config.js';
import { t } from './i18n.js';
import { MENU, runMenuAction } from './menu.js';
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
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU.tailor,
      title: t('menuTailor'),
      contexts: ['selection'],
    });
    chrome.contextMenus.create({
      id: MENU.save,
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

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const action = info.menuItemId;
  if (action !== MENU.tailor && action !== MENU.save) return;
  if (!tab?.id || !/^https?:/.test(tab.url ?? '')) return;
  const tabId = tab.id;
  const mark = (state: keyof typeof BADGE | null) => {
    void chrome.action.setBadgeText({
      tabId,
      text: state ? BADGE[state].text : '',
    });
    if (state) {
      void chrome.action.setBadgeBackgroundColor({
        tabId,
        color: BADGE[state].color,
      });
    }
    /* A result stays a few seconds; "working" stays until it is replaced. */
    if (state === 'done' || state === 'failed') {
      setTimeout(
        () => void chrome.action.setBadgeText({ tabId, text: '' }),
        5000,
      );
    }
  };
  void runMenuAction(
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
      openTab: (url) => void chrome.tabs.create({ url, index: tab.index + 1 }),
      mark,
      appUrl: APP_URL,
      extensionId: chrome.runtime.id,
    },
  );
});
