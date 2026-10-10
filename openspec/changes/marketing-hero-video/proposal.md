# marketing-hero-video

## Why

The English home page shows the product as an animated markup demo. A recorded walkthrough now
exists — a real candidate (Daniela, a senior accountant) going from sign-up through the interview,
the tailored resume, a template and a cover letter, narrated and captioned in 1:46. It shows the
real app working, which the markup demo can only suggest, and it answers "what is this?" faster
than any section below the fold.

It only earns that if it is seen. A visitor who lands on the page must see it playing at once, and
a visitor who scrolls on to pricing or the FAQ before it finishes should not lose it.

## What Changes

- The English home page's hero figure becomes the **walkthrough video**, in place of the markup
  demo, beside the headline and primary call to action.
- It **starts playing muted** as soon as the page loads, loops, and carries the browser's own
  controls, so sound is one click away. With reduced motion it does not start on its own; without
  script it shows its poster and plays on request.
- While it is playing and the hero is scrolled out of view, the same video **docks into a small
  player in the bottom-right corner** and stays there over every section, with a close button.
  Scrolling back to the hero returns it to the hero. Closing it pauses it and keeps it in the hero
  for the rest of the visit.
- Two encodings ship (1080p for wide screens, 720p for narrow ones) with a still poster taken from
  the tailored-resume scene, under `/media/`, cached as immutable and versioned by file name.
- The page's one script gains the play and docking behaviour. It stays byte-identical on every
  page and its CSP hash in `firebase.json` is updated. The marketing CSP gains `media-src 'self'`,
  without which the browser refuses the video.
- The Spanish home page keeps the markup demo: the video's narration and captions are English.

## Non-goals

- No Spanish cut of the video, and no subtitle track (captions are burned in).
- No third-party player, video host or analytics on playback.
- No change to the hero's copy, its calls to action, or the first-scroll behaviour.

## Impact

- `apps/marketing`: `index.html` (page script), `src/content.ts`, `src/locale.ts`,
  `src/render.ts`, `src/site.css`, `src/render.spec.ts`, `vite.config.mts`, `public/media/`.
- `firebase.json`: marketing CSP (`media-src`, script hash) and a cache rule for `/media/**`.
- Modifies the `marketing-site` capability's hero requirement (last revised by
  `marketing-hero-demo`, #102).
- **Cost / PII:** zero LLM spend. No personal data: the candidate and company in the video are
  invented. About 7–12 MB per first view of the video, served from Hosting's CDN.
