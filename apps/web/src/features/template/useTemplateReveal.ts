import { useEffect, useState } from 'react';
import { preloadTemplate } from '@resumekit/react';
import type { TemplateId } from '@resumegraph/core';

/**
 * How long the page takes to fade out, and back in: `duration-[80ms]` on the
 * editor in `TemplateEditor.tsx`. Half `--dur-fast`, because the candidate is
 * waiting on it: long enough to read as a change of page, short enough not to
 * read as a wait.
 */
const FADE_MS = 80;
/**
 * The longest a switch waits for typefaces before showing the page anyway. A
 * slow or failed font must never hide the resume; the browser then draws the
 * fallback, as it would have without this.
 */
const FONT_WAIT_MS = 1500;

/**
 * Which template to draw, and whether the page is hidden while a new one gets
 * ready.
 *
 * Every resumekit typeface is `font-display: swap`, and each template sets its
 * own. Drawn at once, a newly chosen template showed in a fallback face for a
 * moment and then jumped to its own: a change of style and size the candidate
 * could see. So a switch:
 *
 * 1. fades the page out, while the template's module and stylesheet load;
 * 2. draws the new template, still hidden;
 * 3. waits for the faces that layout asked for (`document.fonts.ready`),
 *    capped at {@link FONT_WAIT_MS};
 * 4. fades it in, finished.
 *
 * The first template is drawn at once: there is nothing on screen yet to swap.
 * A choice made while another is still getting ready replaces it.
 */
export function useTemplateReveal(requested: TemplateId): {
  shown: TemplateId;
  hidden: boolean;
} {
  const [shown, setShown] = useState(requested);
  /* Drawn, but its faces may still be loading. */
  const [settling, setSettling] = useState(false);

  useEffect(() => {
    if (requested === shown) return;
    let live = true;
    const swap = () => {
      if (!live) return;
      setSettling(true);
      setShown(requested);
    };
    /* A template that fails to load is still switched to: the document's own
       Suspense boundary and error handling take it from there. */
    void Promise.all([preloadTemplate(requested), wait(fadeMs())]).then(
      swap,
      swap,
    );
    return () => {
      live = false;
    };
  }, [requested, shown]);

  useEffect(() => {
    if (!settling) return;
    let live = true;
    void fontsSettled().then(() => {
      if (live) setSettling(false);
    });
    return () => {
      live = false;
    };
  }, [settling, shown]);

  /* Hidden from the render the choice arrives in, not one effect later: the
     fade starts on the click. */
  return { shown, hidden: requested !== shown || settling };
}

/** No fade to wait out when the candidate has asked for less motion. */
function fadeMs(): number {
  return typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 0
    : FADE_MS;
}

/**
 * Resolves once the faces the page's layout requested have loaded, or after
 * {@link FONT_WAIT_MS}. Two frames first, so the new template has been laid
 * out and its faces are already being fetched when `fonts.ready` is read.
 */
async function fontsSettled(): Promise<void> {
  await frame();
  await frame();
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.race([document.fonts.ready, wait(FONT_WAIT_MS)]);
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const frame = () =>
  new Promise<void>((resolve) =>
    typeof requestAnimationFrame === 'function'
      ? requestAnimationFrame(() => resolve())
      : setTimeout(resolve, 16),
  );
