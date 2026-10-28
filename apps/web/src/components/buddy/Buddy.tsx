import { Avo } from './Avo';

/**
 * The product's buddy: a character that shows what the app is doing. Three are
 * drawn with the same moods and props — `Avo` the avocado, `Ari` the career
 * coach and `Mole`; the app shows Avo (#144).
 *
 * - `idle`: breathes and blinks.
 * - `wave`: waves hello on an empty screen.
 * - `greeting`: a coach saying hello — sways, waves, a sparkle twinkles.
 * - `thinking`: reads, with a thought bubble — analysing a posting.
 * - `typing`: at a laptop — writing a resume or a letter.
 * - `writing`: pencil on a notepad, tongue out — taking notes, drafting.
 * - `working`: filling in a page beside it — building or processing a document.
 * - `hustle`: working hard, lifting a box of documents.
 * - `office`: at its desk, monitor and coffee — keeping the search organised.
 * - `celebrate`: jumps when something is done.
 *
 * Inline SVG with CSS keyframes on `transform` and `opacity` only, so it costs
 * no request and no library and stays on the compositor. Decorative by default:
 * the words next to it carry the meaning; pass `label` when it stands alone.
 */
export type BuddyMood =
  | 'idle'
  | 'wave'
  | 'greeting'
  | 'thinking'
  | 'typing'
  | 'writing'
  | 'working'
  | 'hustle'
  | 'office'
  | 'celebrate';

export interface BuddyProps {
  mood?: BuddyMood;
  /** Rendered width in px; the height follows. */
  size?: number;
  /** Announced name when the buddy is the only content; otherwise hidden. */
  label?: string;
  className?: string;
}

export function Buddy(props: BuddyProps) {
  return <Avo {...props} />;
}
