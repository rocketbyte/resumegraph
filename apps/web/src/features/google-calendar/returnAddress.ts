/** Where Google sends the owner back to: a page of this app. */
export const GOOGLE_RETURN_PATH = '/calendar/google/return';

declare global {
  interface Window {
    /** What Google put in the return address, moved here by `index.html`. */
    __googleCalendarReturn?: string;
  }
}

/**
 * What Google answered, once. The first script in `index.html` takes it out of
 * the address before analytics or error reporting has loaded, so the one-time
 * code is never in anything they read; it is held in memory only.
 */
export function takeGoogleReturn(): URLSearchParams | null {
  const query = window.__googleCalendarReturn;
  delete window.__googleCalendarReturn;
  return query ? new URLSearchParams(query) : null;
}
