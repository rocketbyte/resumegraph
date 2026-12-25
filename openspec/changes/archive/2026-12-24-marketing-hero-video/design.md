# Design — marketing-hero-video

## Decisions

### 1. One video element, moved by a class

The hero holds a 16:9 frame that keeps its size whether or not the video is in it. Docking adds
`is-docked` to the figure; the stylesheet then fixes the `<video>` to the bottom-right corner. One
element means one download, one playback position and one set of controls — a second element for
the corner would restart the video or download it twice.

### 2. Docking follows playback, not scrolling alone

The corner player appears only while the video is playing and its frame is less than a quarter in
view. A visitor who paused it has made a choice; following them with a paused video is nagging.
Closing it pauses it and turns docking off for the visit (in memory, not storage).

### 3. Autoplay from the script, not the attribute

`autoplay` would start the video before anything could check `prefers-reduced-motion`. The page
script calls `play()` when the document is ready unless reduced motion is requested. The video is
`muted` (browsers allow only muted autoplay), `playsinline`, `loop`, with `controls`. With
scripting off it shows the poster and plays on request — it never breaks the page.

### 4. Two encodings chosen by `<source media>`

H.264/AAC MP4 with `faststart`, so playback begins before the file has arrived: 1920×1080 (~12 MB)
for wide screens, 1280×720 (~7 MB) under 900px. `preload="metadata"`; the poster is a 1280px JPEG
(~50 KB) of the tailored-resume scene, the frame that states the result. File names carry a
version (`demo-v1-*`), so `/media/**` is served `immutable` like `/fonts/**`.

### 5. The page script stays one script

The play/dock code joins the existing block in every page's `<script>`, guarded by
`querySelector('.hero-video')`, so it does nothing on pages without the video. The body stays
byte-identical and the hash in `firebase.json` is recomputed; `render.spec.ts` already fails if
they diverge.

### 6. CSP

The marketing policy is `default-src 'none'`, which covers media. `media-src 'self'` is added,
and nothing else.

### 7. English only

`SiteCopy.heroVideo` is set for English and absent for Spanish; `renderHeroFigure` renders the
video when present and the markup demo otherwise.

## Risks

- **A corner player over content on small phones.** It is 44vw wide there, inside the safe area,
  and closable.
- **Bandwidth.** ~7–12 MB on a first view that plays to the end; nothing extra for a visitor who
  leaves early, since it streams.
