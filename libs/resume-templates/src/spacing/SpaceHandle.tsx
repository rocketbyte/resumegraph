import {
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { SECTION_SPACES, SPACE_MAX_STEPS, spaceAtStep } from '@cvgs/core';
import { useSheetZoom } from '../PagedSheet.js';
import { useAutosave } from '../autosave-context.js';
import { useSpace, type SpaceTarget } from './spacing-context.js';
import './spacing.css';

/**
 * What one step is worth in document pixels, when the template has not said.
 *
 * A fallback and nothing more: every template declares `--tpl-space-unit` on
 * its root, in its OWN rhythm, which is what makes a step mean different
 * millimetres in Harvard than in Executive. This is here so that a template
 * added tomorrow without the property still drags rather than sticking.
 */
const FALLBACK_UNIT = 8;

/** How far the pointer must travel, in steps, before the value moves at all. */
const DEAD_ZONE = 0.5;

function unitOf(element: HTMLElement | null): number {
  if (!element) return FALLBACK_UNIT;
  const declared = getComputedStyle(element)
    .getPropertyValue('--tpl-space-unit')
    .trim();
  const parsed = Number.parseFloat(declared);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : FALLBACK_UNIT;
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
 * candidate to hold the mapping in their head. Nothing is drawn until the
 * pointer comes near, so a document nobody is editing reads as a document.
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
  const zoom = useSheetZoom();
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
    const clamped = Math.max(0, Math.min(SPACE_MAX_STEPS, Math.round(next)));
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
    /*
     * Screen pixels per step. The sheet is drawn with CSS `zoom`, so a hand
     * that has moved 30 screen pixels across a page at 115% has moved 26 down
     * the document — without the multiply, the gap would grow faster than the
     * pointer at every zoom but one.
     */
    const perStep = unitOf(root.current) * zoom;
    const element = event.currentTarget;
    /*
     * Capture so the drag survives the pointer leaving a 14px strip, which it
     * does immediately. Optional because it is the one thing here that is not
     * universally implemented — a browser without it still drags, just only
     * while the pointer stays over the handle.
     */
    element.setPointerCapture?.(event.pointerId);
    setDragging(startSteps);

    const move = (e: PointerEvent) => {
      const travelled = (e.clientY - startY) / perStep;
      if (Math.abs(travelled) < DEAD_ZONE && dragging === null) return;
      setDragging(commit(startSteps + travelled));
    };
    const end = () => {
      element.releasePointerCapture?.(event.pointerId);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', end);
      element.removeEventListener('pointercancel', end);
      setDragging(null);
      // A finished act, like adding a role: nothing is still arriving after it.
      saveNow();
    };
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', end);
    element.addEventListener('pointercancel', end);
  };

  /*
   * Everything the drag does, from the keyboard. `editor-usability` names
   * mouse-only editing as a defect, and a gap that could only be opened by
   * dragging would be exactly that — so the handle is a slider, with the
   * behaviour a slider is expected to have.
   */
  const onKeyDown = (event: React.KeyboardEvent) => {
    const by = { ArrowUp: -1, ArrowDown: 1, PageUp: -3, PageDown: 3 }[
      event.key
    ];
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
        aria-valuetext={SECTION_SPACES[spaceAtStep(shown)].name}
        title={`Drag to open up the space above ${label}`}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
      >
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
          data-readout={shown > 0 ? `+${shown}` : 'Space'}
        />
      </span>
    </span>
  );
}

/**
 * What an element needs in order to HAVE a gap above it, and the control for it.
 *
 * Two halves because they belong to different audiences. `rootProps` is the
 * space: padding on the element itself, part of the document, present on paper
 * and in the export and on every read-only surface. `handle` is the control:
 * chrome, absent from all three, and `null` when the document cannot be edited.
 *
 * Padding rather than margin, and that is not a preference. `PagedSheet`
 * clears and rewrites each block's inline `margin-top` on every measuring pass
 * — that is how a block is pushed onto the next sheet — so a margin written
 * here would be erased several times a second. Padding is untouched by it, and
 * is included in the block's measured height, so a spaced entry paginates
 * correctly without the paginator knowing this feature exists.
 */
export interface SpaceSlot {
  /** Spread onto the element the space sits above. */
  rootProps: { 'data-spaced'?: string; style?: CSSProperties };
  /** Rendered INSIDE that element. `null` on a document that is only read. */
  handle: ReactNode;
}

export function useSpaceSlot(target: SpaceTarget, label: string): SpaceSlot {
  const { steps, adjustable } = useSpace(target);
  /*
   * `target` is written inline at nearly every call site — `{ section: 'skills' }`
   * — so it is a new object on every render. Keying the memo on what it SAYS
   * rather than on which object it is keeps the props stable for a document
   * that is being typed into.
   */
  const key = 'section' in target ? `s:${target.section}` : `p:${target.path}`;

  return useMemo(
    () => ({
      rootProps:
        steps > 0
          ? {
              'data-spaced': '',
              style: { '--tpl-space-steps': steps } as CSSProperties,
            }
          : /*
             * Nothing at all when there is no space. An untouched document
             * carries no attribute and no custom property, so "renders exactly
             * as the template defines it" is true of the DOM as well as of the
             * pixels.
             */
            {},
      handle: adjustable ? <SpaceHandle target={target} label={label} /> : null,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [steps, adjustable, key, label],
  );
}
