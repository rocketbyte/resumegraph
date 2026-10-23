import { ExtensionConnectMessageSchema } from '@resumegraph/core';
import { APP_ORIGIN } from './config.js';
import { CONNECT_TOKEN_KEY } from './auth-handoff.js';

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
