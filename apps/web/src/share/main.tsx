/*
 * The public page for a shared resume (`public-resume-link`, #142): a second
 * entry of the app, so a recruiter downloads the template and nothing else —
 * no sign-in SDK, no shell, no router, no editor, no telemetry.
 *
 * Kept small on purpose: the resume is the page, so its request leaves before
 * React and the template are even downloaded, and the two arrive together.
 */
import { fetchPublicResume } from './load';

/* `/r/{link_id}`: the last segment of the path, whatever the host prefixes. */
const linkId = window.location.pathname.split('/').filter(Boolean).at(-1) ?? '';
const first = fetchPublicResume.get(linkId);
/* Handled by the page; this only keeps an early failure from being "unhandled". */
first.catch(() => undefined);

/* The interface font, without holding the first paint (see `share.html`). */
const font = document.createElement('link');
font.rel = 'stylesheet';
font.href =
  'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400..800&display=swap';
document.head.append(font);

void import('./render').then(({ render }) => render(linkId, first));
