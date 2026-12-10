import { useCallback, useEffect, useRef, useState } from 'react';
import { preloadTemplate } from '@resumekit/react';
import type { TemplateId } from '@resumegraph/core';

/**
 * The longest a switch keeps the old template on screen. A template whose
 * module or typefaces are slow must never strand the candidate on the one they
 * left: past this, the new template is drawn as it is, as it would have been
 * without any of this.
 */
const SWITCH_CAP_MS = 2000;

/**
 * Templates whose faces this page has already loaded: drawn at some point in
 * this session, or warmed for a switch. Switching back to one needs no warm-up
 * and is drawn as soon as its module answers, which for a loaded one is at once.
 */
const warmed = new Set<TemplateId>();

/**
 * Which template the editor draws, and which one is getting ready to replace it.
 *
 * Every resumekit typeface is `font-display: swap`, and each template sets its
 * own. Drawn at once, a newly chosen template showed in a fallback face for a
 * moment and then jumped to its own. Hiding the page while it settled traded
 * that jump for a blink. So the page is never hidden:
 *
 * 1. the template being left stays drawn and usable;
 * 2. the chosen one's module loads, then it is rendered off-screen, read-only,
 *    with the same resume (`warming`), which makes the browser fetch exactly
 *    the faces it will need;
 * 3. when that render is ready (`ready`, from its `onReady`), the editor draws
 *    the new template in one commit, its faces already loaded.
 *
 * A template already warmed this session skips step 2. A choice made while
 * another is getting ready replaces it; a `ready` from a template no longer
 * chosen is ignored.
 */
export function useTemplateSwitch(requested: TemplateId): {
  /** The template to draw. */
  shown: TemplateId;
  /** A switch is under way: the page shown is about to be replaced. */
  preparing: boolean;
  /** The template to render off-screen, once its module is loaded. */
  warming: TemplateId | null;
  /** The off-screen render of `id` is ready: draw it. */
  ready: (id: TemplateId) => void;
} {
  const [shown, setShown] = useState(requested);
  const [loaded, setLoaded] = useState<TemplateId | null>(null);
  const latest = useRef(requested);
  latest.current = requested;

  /* The template on screen has its faces loaded once the page is ready, long
     before anyone can switch away from it and back. */
  useEffect(() => {
    warmed.add(shown);
  }, [shown]);

  useEffect(() => {
    if (requested === shown) return;
    let live = true;
    const show = () => {
      if (live) setShown(requested);
    };
    void preloadTemplate(requested).then(
      () => {
        if (!live) return;
        if (warmed.has(requested)) setShown(requested);
        else setLoaded(requested);
      },
      /* A template that fails to load is still switched to: the document's own
         error handling takes it from there. */
      show,
    );
    const cap = setTimeout(show, SWITCH_CAP_MS);
    return () => {
      live = false;
      clearTimeout(cap);
    };
  }, [requested, shown]);

  const ready = useCallback((id: TemplateId) => {
    warmed.add(id);
    if (id === latest.current) setShown(id);
  }, []);

  const preparing = requested !== shown;
  return {
    shown,
    preparing,
    warming: preparing && loaded === requested ? requested : null,
    ready,
  };
}
