import { useLayoutEffect, useRef, useState } from 'react';
import { letterDate, type CoverLetter } from '@resumegraph/core';
import { LetterDocument } from '@resumekit/react';

/** US Letter at 96 CSS px per inch — the page the resume templates use. */
const PAGE_WIDTH = 8.5 * 96;

/** The page's scale to fit its frame: never above 1, so it is never blurred. */
function useFitDown(): [React.RefObject<HTMLDivElement | null>, number] {
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const node = frame.current;
    if (!node) return;
    /* The CONTENT box: `clientWidth` counts the frame's own padding, and a page
       scaled to include it fills the canvas the sheet is meant to sit on. */
    const measure = () => {
      const style = getComputedStyle(node);
      const room =
        node.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
      setScale(Math.min(1, Math.max(0.3, room / PAGE_WIDTH)));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [frame, scale];
}

export interface LetterSheetProps {
  letter: CoverLetter;
  /** ISO-8601 — the letter's date line. */
  date: string;
}

/**
 * A cover letter as the page it will be sent as, fitted to its frame.
 *
 * The page itself is `LetterDocument`, the same component the exported PDF is
 * drawn from, so what is downloaded is what was shown.
 */
export function LetterSheet({ letter, date }: LetterSheetProps) {
  const [frame, scale] = useFitDown();
  return (
    <div
      className="flex w-full min-w-0 justify-center rounded-(--radius-md) bg-[color-mix(in_oklab,var(--color-border)_32%,var(--color-surface))] p-(--space-6)"
      ref={frame}
    >
      <div
        className="rounded-[2px] shadow-[0_0_0_1px_rgb(0_0_0/6%),0_2px_4px_rgb(0_0_0/10%),0_16px_32px_-8px_rgb(0_0_0/22%)] dark:shadow-[0_0_0_1px_rgb(255_255_255/12%),0_18px_36px_-10px_rgb(0_0_0/70%)]"
        style={{ zoom: scale }}
      >
        <LetterDocument letter={letter} date={letterDate(date)} />
      </div>
    </div>
  );
}
