import { ExtensionConnectMessageSchema } from '@resumegraph/core';
import { CONNECT_TOKEN_KEY } from './auth-handoff.js';
import { firebaseSession } from './auth.js';
import { config } from './config.js';
import { t } from './i18n.js';
import {
  FAILED_KEY,
  MENU,
  READY_RUN_KEY,
  runMenuAction,
  type FailedAction,
  type MenuAction,
} from './menu.js';
import { readPosting, type RawPosting } from './reader.js';
import { trackerClient } from './session-client.js';

/**
 * The app's connect page hands over a sign-in token. Only from the app's
 * origin (the manifest limits callers too) and only in the agreed shape. It
 * waits in session storage, which web pages cannot read, until it is used.
 */
chrome.runtime.onMessageExternal.addListener((message, sender, respond) => {
  const parsed = ExtensionConnectMessageSchema.safeParse(message);
  if (sender.origin !== config.appOrigin || !parsed.success) {
    respond({ ok: false });
    return false;
  }
  void chrome.storage.session
    .set({ [CONNECT_TOKEN_KEY]: parsed.data.token })
    .then(() => respond({ ok: true }));
  return true;
});

/*
 * One "Resume Graph" parent: with two items of its own, Chrome would group
 * them under the extension's full store name instead.
 */
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    const contexts: ['selection'] = ['selection'];
    chrome.contextMenus.create({
      id: MENU.root,
      title: 'Resume Graph',
      contexts,
    });
    chrome.contextMenus.create({
      id: MENU.tailor,
      parentId: MENU.root,
      title: t('menuTailor'),
      contexts,
    });
    chrome.contextMenus.create({
      id: MENU.save,
      parentId: MENU.root,
      title: t('menuSave'),
      contexts,
    });
  });
});

const BADGE = {
  busy: { text: '…', color: '#245da5', title: 'actionTitle' },
  done: { text: '✓', color: '#16794a', title: 'readyTitle' },
  failed: { text: '!', color: '#b42318', title: 'failedTitle' },
  attention: { text: '1', color: '#245da5', title: 'attentionTitle' },
} as const;
type Mark = keyof typeof BADGE;

/** The icon's mark, on every tab; anything but "working" stays until seen. */
function mark(state: Mark | null) {
  void chrome.action.setBadgeText({ text: state ? BADGE[state].text : '' });
  if (state) {
    void chrome.action.setBadgeBackgroundColor({ color: BADGE[state].color });
  }
  void chrome.action.setTitle({
    title: t(state ? BADGE[state].title : 'actionTitle'),
  });
}

/* Right-click actions this worker is running. */
let running = 0;

/*
 * A worker that starts has nothing in flight: a "working" mark left by one
 * the browser stopped is stale. The app still announces how that resume ended.
 */
void chrome.action.getBadgeText({}).then((text) => {
  if (running === 0 && text === BADGE.busy.text) mark(null);
});

/**
 * Chrome stops an idle service worker after 30 seconds; a resume takes a
 * minute or two. An extension call every 20 seconds keeps it running while
 * the request is out, and only then.
 */
async function keepAwake<T>(work: Promise<T>): Promise<T> {
  running += 1;
  const timer = setInterval(
    () => void chrome.runtime.getPlatformInfo(),
    20_000,
  );
  try {
    return await work;
  } finally {
    clearInterval(timer);
    running -= 1;
  }
}

function run(
  action: MenuAction,
  selectionText: string,
  pageUrl: string,
  pageTitle: string,
  readTab: () => Promise<RawPosting | null>,
  tabIndex?: number,
) {
  return keepAwake(
    runMenuAction(action, selectionText, pageUrl, pageTitle, {
      client: trackerClient(),
      signedIn: async () => Boolean(await firebaseSession.current()),
      readTab,
      openTab: (url) =>
        void chrome.tabs.create({
          url,
          ...(tabIndex !== undefined && { index: tabIndex + 1 }),
        }),
      mark,
      /* Chrome 127+ can open it from a menu click; otherwise the badge says it. */
      openPopup: () => void chrome.action.openPopup?.().catch(() => undefined),
      ready: (runId) => chrome.storage.session.set({ [READY_RUN_KEY]: runId }),
      remember: (failure) =>
        failure
          ? chrome.storage.session.set({ [FAILED_KEY]: failure })
          : chrome.storage.session.remove(FAILED_KEY),
      sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
      appUrl: config.appUrl,
      extensionId: chrome.runtime.id,
    }),
  );
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const action = info.menuItemId;
  if (action !== MENU.tailor && action !== MENU.save) return;
  if (!tab?.id || !/^https?:/.test(tab.url ?? '')) return;
  const tabId = tab.id;
  void run(
    action,
    info.selectionText ?? '',
    tab.url ?? '',
    tab.title ?? '',
    async () => {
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
    tab.index,
  );
});

/** The popup's "Try again": the same action, from what was read then. */
chrome.runtime.onMessage.addListener((message, sender) => {
  const fromOwnPage =
    sender.id === chrome.runtime.id &&
    sender.url?.startsWith(chrome.runtime.getURL(''));
  if (!fromOwnPage || message?.type !== 'rg.retry') return;
  void chrome.storage.session.get(FAILED_KEY).then((got) => {
    const failed = got[FAILED_KEY] as FailedAction | undefined;
    if (!failed) return;
    void run(
      failed.action,
      failed.selectionText,
      failed.pageUrl,
      failed.pageTitle,
      async () => failed.raw,
    );
  });
});
