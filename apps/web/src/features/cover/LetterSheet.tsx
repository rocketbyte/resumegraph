import { useLayoutEffect, useRef, useState } from 'react';
import type { CoverLetter } from '@cvgs/core';

/** US Letter at 96 CSS px per inch — the page the resume templates use. */
const PAGE_WIDTH = 8.5 * 96;

/** The page's scale to fit its frame: never above 1, so it is never blurred. */
function useFitDown(): [React.RefObject<HTMLDivElement | null>, number] {
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const node = frame.current;
    if (!node) return;
    const measure = () =>
      setScale(Math.min(1, Math.max(0.3, node.clientWidth / PAGE_WIDTH)));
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
 * A cover letter as the page it will be sent as: US Letter, one-inch margins,
 * business block format — sender, date, recipient, salutation, body, sign-off,
 * all flush left.
 */
export function LetterSheet({ letter, date }: LetterSheetProps) {
  const [frame, scale] = useFitDown();
  const dated = new Date(date).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="letter-sheet-frame" ref={frame}>
      <article
        className="letter-sheet"
        style={{ zoom: scale }}
        aria-label="Cover letter"
      >
        <p className="letter-sheet__sender">{letter.signature}</p>
        <p className="letter-sheet__date">{dated}</p>
        {letter.recipient && (
          <p className="letter-sheet__recipient">{letter.recipient}</p>
        )}
        <p>{letter.greeting}</p>
        {letter.paragraphs.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
        <p className="letter-sheet__closing">{letter.closing}</p>
        <p className="letter-sheet__signature">{letter.signature}</p>
      </article>
    </div>
  );
}
