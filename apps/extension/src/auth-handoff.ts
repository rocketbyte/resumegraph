/** Where the service worker leaves the token the connect page handed over. */
export const CONNECT_TOKEN_KEY = 'resumegraph.connectToken';

/** The token waiting to be exchanged, taken so it is used once. */
export async function takeConnectToken(): Promise<string | null> {
  const stored = await chrome.storage.session.get(CONNECT_TOKEN_KEY);
  const token = stored[CONNECT_TOKEN_KEY];
  if (typeof token !== 'string' || !token) return null;
  await chrome.storage.session.remove(CONNECT_TOKEN_KEY);
  return token;
}
