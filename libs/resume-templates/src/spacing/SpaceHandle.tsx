import {
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  SECTION_SPACES,
  SPACE_MAX_STEPS,
  SPACE_QUANTUM,
  spaceAtStep,
} from '@cvgs/core';
import { useAutosave } from '../autosave-context.js';
import { useSpace, type SpaceTarget } from './spacing-context.js';
import './spacing.css';

/**
 * What one step is worth on screen, when it cannot be measured at all.
 *
 * A fallback for an environment with no layout — a test renderer — and nothing
 * more. Every real drag measures.
 */
const FALLBACK_UNIT = 8;

/** How many units the probe is tall, so the answer has sub-pixel precision. */
const PROBE_UNITS = 10;

/** How far the pointer must travel, in steps, before the value moves at all. */
const DEAD_ZONE = SPACE_QUANTUM;

/**
 * One step of this template's rhythm, in SCREEN pixels — measured, not read.
 *
 * `getComputedStyle().getPropertyValue('--tpl-space-unit')` looks like the way
 * to ask, and it is not: a custom property is substituted rather than computed,
 * so what comes back is the literal text `calc(2pt * var(--h-scale) * …)`.
 * `parseFloat` made `NaN` of that and the drag quietly used the fallback — 8px
 * per step against a real unit of under three, so the gap crawled at a third of
 * the pointer and a candidate dragging back up ran out of screen before they
 * ran out of gap.
 *
 * A probe answers exactly. It is laid out INSIDE the zoomed sheet, so its rect
 * is already in screen pixels and the zoom needs no separate correction — which
 * is the second thing this used to get wrong on its own. Ten units tall, so a
 * sub-pixel unit still measures to a useful precision.
 *
 * Once per press, not once per frame: it forces a layout, and the drag that
 * follows must not.
 */
function unitOf(element: HTMLElement | null): number {
  if (!element?.ownerDocument) return FALLBACK_UNIT;
  const probe = element.ownerDocument.createElement('span');
  probe.style.cssText = `position:absolute;visibility:hidden;pointer-events:none;width:0;height:calc(var(--tpl-space-unit, 8px) * ${PROBE_UNITS})`;
  element.append(probe);
  const measured = probe.getBoundingClientRect().height / PROBE_UNITS;
  probe.remove();
  return measured > 0 ? measured : FALLBACK_UNIT;
}

export interface SpaceHandleProps {
  /** The gap this acts on — a named section, or one entry by its path. */
  target: SpaceTarget;
  /** What the gap is above, for the control's accessible name. */
  label: string;
}

/**
 * The gap above something, as a control.
 *
 * The affordance IS the space: it sits at the position the space will appear,
 * rather than being a field in a panel that names a region by word and asks the
 * candidate to hold the mapping in their head.
 *
 * What is drawn at rest is a small knob OUTSIDE the sheet, in the canvas beside
 * it, and nothing on the page at all. That split is the whole design. Spacing is
 * structural — it belongs to the document rather than to whichever component
 * happens to sit below it — and a capability nobody can see is a capability
 * nobody uses, so the knobs run down the edge of the paper as a quiet column
 * saying every one of these gaps can be moved. Marking the page itself would
 * have been the other failure: a résumé with furniture between its parts reads
 * as a form, and the candidate is looking at their own document. The line is
 * drawn across the gap only under the pointer.
 *
 * All of them on the LEFT. They were briefly alternated so that adjacent knobs
 * could be told apart; with the column outside the paper it is a column, read
 * as one thing, and alternating it merely made the eye hunt for the next one.
 *
 * Absolutely positioned, and that is load-bearing rather than cosmetic: it must
 * add nothing to the flow, because the space it records is already in the flow
 * as padding on the element it belongs to. A control that occupied height would
 * be a control that moved the page by existing.
 *
 * **Chrome, and the space is not.** The handle carries `data-chrome`, so the
 * print rules and the export renderer drop it; the padding it writes is part of
 * the document and prints. That split is the whole of why the value is stored
 * and the control is not.
 *
 * The drag is arithmetic on a pointer, and `useSpace` is where that arithmetic
 * becomes a catalog token — so every position this can be dragged to is a value
 * the product has vetted, which is what keeps the ATS guarantee enumerable.
 */
export function SpaceHandle({ target, label }: SpaceHandleProps) {
  const { steps, adjustable, setSteps } = useSpace(target);
  const { saveNow } = useAutosave();
  const root = useRef<HTMLSpanElement>(null);

  /**
   * What the gap reads WHILE it is being dragged.
   *
   * The stored value arrives back through the screen's state and a re-render,
   * which is a round trip per frame of a drag; holding the live figure here
   * keeps the readout under the cursor honest without waiting for it.
   */
  const [dragging, setDragging] = useState<number | null>(null);
  const shown = dragging ?? steps;

  /**
   * What has been ASKED for, as against what has come back.
   *
   * A press travels a long way before it returns: through the screen's state,
   * the presentation context, and a re-render of the document. A key event is
   * discrete, so React flushes that render immediately — and the next repeat
   * arrives before the value has finished the trip. Reading `steps` in the
   * handler therefore added every repeat to the same stale number, and somebody
   * leaning on the arrow key watched the gap open exactly one step.
   *
   * `seen` is what makes the ref safe to keep. A render that carries a value we
   * have not seen from upstream — a reload, a document swap — adopts it; a
   * render that merely repeats the value we already knew leaves the pending
   * figure alone rather than overwriting it with the past.
   */
  const latest = useRef(steps);
  const seen = useRef(steps);
  if (steps !== seen.current) {
    seen.current = steps;
    latest.current = steps;
  }

  if (!adjustable) return null;

  const commit = (next: number) => {
    /*
     * Quantised here as well as in `spaceAtStep`, so that what the readout says
     * and what gets stored are the same number. Rounding only on the way in
     * would leave the figure under the cursor drifting between the scale's
     * values while the document moved in whole ones.
     */
    const wanted = Math.round(next / SPACE_QUANTUM) * SPACE_QUANTUM;
    const clamped = Number(
      Math.max(0, Math.min(SPACE_MAX_STEPS, wanted)).toFixed(1),
    );
    latest.current = clamped;
    if (clamped !== steps) setSteps(clamped);
    return clamped;
  };

  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    // Left button only, and never a drag that began on a text selection.
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();

    const startY = event.clientY;
    const startSteps = latest.current;
    const perStep = unitOf(root.current);
    const element = event.currentTarget;
    const view = element.ownerDocument.defaultView ?? window;

    /*
     * Capture keeps the pointer's events coming to this element once it leaves
     * a 14px strip, which it does immediately. Optional because it is not
     * universally implemented, and because the listeners below no longer depend
     * on it.
     */
    element.setPointerCapture?.(event.pointerId);
    setDragging(startSteps);

    /*
     * Bound to the WINDOW, and torn down as one.
     *
     * They were on the element, on the assumption that pointer capture would
     * bring every event back to it. When capture does not take — an unsupported
     * browser, a pointer id already released, a synthesised event — the release
     * happens somewhere else, the teardown never runs, and the gap goes on
     * following the pointer with nothing pressed. A drag that outlives the
     * press is the worst kind of control: the document keeps changing while the
     * candidate is trying to read it.
     *
     * The window hears the release wherever it lands, and one `AbortController`
     * removes all three at once so there is no list to keep in step.
     */
    const drag = new AbortController();
    const { signal } = drag;

    const move = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) return;
      /*
       * And a second guard, for the release nobody reported: a pointer that
       * arrives with no button held is a pointer that came up somewhere this
       * window never heard about — a drag out of the viewport, a devtools
       * pause, an alert.
       */
      if (e.buttons === 0) {
        end();
        return;
      }
      const travelled = (e.clientY - startY) / perStep;
      if (Math.abs(travelled) < DEAD_ZONE && latest.current === startSteps) {
        return;
      }
      setDragging(commit(startSteps + travelled));
    };

    const end = () => {
      if (signal.aborted) return;
      drag.abort();
      element.releasePointerCapture?.(event.pointerId);
      setDragging(null);
      // A finished act, like adding a role: nothing is still arriving after it.
      saveNow();
    };

    view.addEventListener('pointermove', move, { signal });
    view.addEventListener('pointerup', end, { signal });
    view.addEventListener('pointercancel', end, { signal });
    // A window that loses the pointer entirely — an alt-tab mid-drag.
    view.addEventListener('blur', end, { signal });
  };

  /*
   * Everything the drag does, from the keyboard. `editor-usability` names
   * mouse-only editing as a defect, and a gap that could only be opened by
   * dragging would be exactly that — so the handle is a slider, with the
   * behaviour a slider is expected to have.
   */
  const onKeyDown = (event: React.KeyboardEvent) => {
    /*
     * One quantum per press, and a whole unit per page — the same relationship
     * a slider has between its arrow and its page keys, so the keyboard can
     * both nudge a gap and cross the scale without a hundred presses.
     */
    const by = {
      ArrowUp: -SPACE_QUANTUM,
      ArrowDown: SPACE_QUANTUM,
      PageUp: -1,
      PageDown: 1,
    }[event.key];
    const to =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? SPACE_MAX_STEPS
          : undefined;
    if (by === undefined && to === undefined) return;
    event.preventDefault();
    commit(to ?? latest.current + (by as number));
    saveNow();
  };

  return (
    <span
      ref={root}
      className="tpl-space"
      data-chrome
      contentEditable={false}
      data-set={shown > 0 ? '' : undefined}
      data-dragging={dragging !== null ? '' : undefined}
    >
      <span
        role="slider"
        tabIndex={0}
        className="tpl-space__grip"
        aria-label={`Space above ${label}`}
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={SPACE_MAX_STEPS}
        aria-valuenow={shown}
        // The scale is fifths, so the announced value has to be too.
        aria-valuetext={SECTION_SPACES[spaceAtStep(shown)]?.name ?? 'None'}
        title={`Drag up or down to change the space above ${label}`}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
      >
        {/*
         * The knob is what stands in the margin at rest, and the line is what
         * joins it to the gap once somebody is looking. Both are drawn by the
         * stylesheet; neither carries text — see the readout below.
         */}
        <span className="tpl-space__knob" aria-hidden="true" />
        <span className="tpl-space__line" aria-hidden="true" />
        {/*
         * The readout is an ATTRIBUTE the stylesheet draws, never a text node —
         * the same rule the field placeholders follow, and for a sharper reason
         * here. A handle sits in every gap of the document, so a word in this
         * element is a word in the résumé's `textContent`: it would ride along
         * with a candidate's own copy-and-paste and be read back by anything
         * parsing the page. The accessible name says the same thing properly,
         * on the slider, where a screen reader expects it.
         */}
        <span
          className="tpl-space__readout"
          aria-hidden="true"
          data-readout={shown > 0 ? `+${shown.toFixed(1)}` : 'Space'}
        />
      </span>
    </span>
  );
}

/**
 * What an element needs in order to have a gap ABOVE it, and the control for it.
 *
 * Two halves, and neither of them is an element of its own. `rootProps` goes on
 * the résumé's own element — a marker and a step count, no box — and the space
 * itself is drawn by that element's own `margin-top`, which its template already
 * declares and which this only adds to. `handle` is absolutely positioned, so it
 * hangs in the margin above the element and occupies no layout at all.
 *
 * That is the whole point of the shape. A WRAPPER was the obvious way to hold a
 * gap and its control together, and it was wrong twice over: it is a real
 * element, present in the editor and absent from the preview, so the same
 * document measured differently in the two; and it made every entry an only
 * child, which quietly broke `:first-of-type` in Harvard and the `+` rule in
 * Cobalt — the editor drew 4pt above every role where the preview drew 7. A
 * control has no business changing what the document is.
 *
 * MARGIN and not padding: margin sits outside the border box, so the entry's
 * own selection outline is the same box whether or not there is space above it,
 * and the space reads as document between two entries rather than as part of the
 * one below.
 */
export interface SpaceSlot {
  /**
   * Spread onto the résumé element the space sits above.
   *
   * Two markers, because they answer two questions and are true at different
   * times. `data-gap` says this element HOSTS a control — it is what gives the
   * handle a positioning context, and it exists only where the document can be
   * edited. `data-spaced` says this element CARRIES space, which is a fact
   * about the document and so is identically true in the editor, the preview
   * and the export. Rolling them into one meant the editor styled every gap as
   * though it were open.
   */
  rootProps: {
    'data-gap'?: string;
    'data-spaced'?: string;
    style?: CSSProperties;
  };
  /** Rendered INSIDE that element, as chrome. `null` on a read-only document. */
  handle: ReactNode;
}

export function useSpaceSlot(target: SpaceTarget, label: string): SpaceSlot {
  const { steps, adjustable } = useSpace(target);
  /*
   * `target` is written inline at nearly every call site — `{ section: 'skills' }`
   * — so it is a new object on every render. Keying the memo on what it SAYS
   * rather than on which object it is keeps the props stable for a document
   * being typed into.
   */
  const key = 'section' in target ? `s:${target.section}` : `p:${target.path}`;

  return useMemo(
    () => ({
      /*
       * A document being READ with no space gets neither marker, no property
       * and no handle — so the export renderer and the saved-résumé view
       * produce exactly the DOM they always did.
       */
      rootProps: {
        ...(adjustable ? { 'data-gap': '' } : {}),
        ...(steps > 0
          ? {
              'data-spaced': '',
              style: { '--tpl-space-steps': steps } as CSSProperties,
            }
          : {}),
      },
      handle: adjustable ? <SpaceHandle target={target} label={label} /> : null,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [steps, adjustable, key, label],
  );
}
