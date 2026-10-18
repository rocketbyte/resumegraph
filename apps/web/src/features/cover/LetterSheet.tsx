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
    <div className="letter-sheet-frame" ref={frame}>
      <div className="letter-sheet-page" style={{ zoom: scale }}>
        <LetterDocument letter={letter} date={letterDate(date)} />
      </div>
    </div>
  );
}
