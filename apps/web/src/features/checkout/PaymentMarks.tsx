import { securityHeading, securityNote } from './checkoutCopy.js';
import { cn } from '@/lib/utils';

/**
 * The acceptance marks, centred under the payment column.
 *
 * WHY THESE EXIST AS DRAWN SVG. `upgradeCopy.ts` records the earlier decision
 * not to show network marks at all — "using a network's mark is a licensing
 * question, and a plain list answers the reader's question exactly as well" —
 * which is true of a pricing page and stops being true at the payment step,
 * where the row of marks is itself the reassurance being asked for. The
 * decision was overridden deliberately, not forgotten.
 *
 * They are drawn here rather than shipped as brand assets because the licensed
 * artwork is not in this repository. Each network publishes an official
 * acceptance mark under its brand guidelines; if those files are added, the
 * body of the matching component below is the only thing that changes — the
 * row, its sizing, and its markup stay as they are.
 *
 * NO REMOTE IMAGES, deliberately. The obvious shortcut is PayPal's hosted mark
 * URLs, which would put a third-party request on the payment step, make the
 * trust row disappear when that host is slow, and tell that host who is
 * checking out and when.
 *
 * Every mark sits on its own light chip. The brand colours are fixed values —
 * a network's mark is the same red in both themes — so the chip supplies the
 * light ground they are specified against, instead of the marks going muddy on
 * a dark screen.
 */
export function PaymentMarks() {
  return (
    <section
      className="mt-(--space-6) grid justify-items-center gap-(--space-3) border-t border-(--color-border) pt-(--space-5) text-center"
      aria-label={securityHeading()}
    >
      <p className="flex items-center gap-(--space-2) text-(length:--text-xs) font-bold tracking-(--tracking-caps) uppercase text-(--color-text-subtle)">
        <LockIcon />
        {securityHeading()}
      </p>

      {/*
       * A list, because it is one: the payment methods this checkout accepts.
       * Each mark carries its name as text for a screen reader, so the row is
       * not a wall of unlabelled graphics.
       */}
      <ul className="m-0 flex list-none flex-wrap items-center justify-center gap-(--space-2) p-0">
        <Mark name="Visa">
          <VisaMark />
        </Mark>
        <Mark name="Mastercard">
          <MastercardMark />
        </Mark>
        <Mark name="American Express">
          <AmexMark />
        </Mark>
        <Mark name="PayPal">
          <PayPalMark />
        </Mark>
        {/* Wider chip: this one is a word, not a square device. */}
        <Mark name="3-D Secure" wide>
          <SecureMark />
        </Mark>
      </ul>

      <p className="max-w-[32rem] text-(length:--text-xs) text-(--color-text-muted)">
        {securityNote()}
      </p>
    </section>
  );
}

/** One chip in the row: the drawn mark, plus its name for assistive tech. */
function Mark({
  name,
  wide,
  children,
}: {
  name: string;
  /** For a mark set as a word rather than a device, which needs the room. */
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li
      className={cn(
        'flex h-[2.4rem] w-14 items-center justify-center rounded-(--radius-md) border border-[oklch(0.88_0.01_256)] bg-white px-(--space-2)',
        wide && 'w-20',
      )}
    >
      {children}
      <span className="sr-only">{name}</span>
    </li>
  );
}

/* -------------------------------------------------------------------------
 * The marks.
 *
 * All drawn on a 48x32 viewBox so the row aligns without per-mark nudging,
 * and `aria-hidden` because the accessible name is the text beside them.
 * ---------------------------------------------------------------------- */

function VisaMark() {
  return (
    <svg viewBox="0 0 48 32" className="block size-full" aria-hidden="true">
      <text
        x="24"
        y="21"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="14"
        fontStyle="italic"
        fontWeight="700"
        letterSpacing="0.5"
        fill="#1434CB"
      >
        VISA
      </text>
    </svg>
  );
}

function MastercardMark() {
  /*
   * Two interlocking circles. The middle band is the overlap of the red and
   * the amber, drawn as its own shape because opacity blending would shift
   * both brand colours rather than only the intersection.
   */
  return (
    <svg viewBox="0 0 48 32" className="block size-full" aria-hidden="true">
      <circle cx="18" cy="16" r="9" fill="#EB001B" />
      <circle cx="30" cy="16" r="9" fill="#F79E1B" />
      {/*
       * The overlap is a LENS, computed rather than eyeballed: with centres 12
       * apart and r=9, the circles meet at x=24, y=16±sqrt(9²−6²)=16±6.708.
       * Each edge of the lens is an arc of the opposite circle, so the band is
       * exactly the intersection — an approximation here reads instantly as a
       * wrong logo, and an opacity blend would tint both brand colours instead
       * of only the part where they cross.
       */}
      <path
        d="M24 9.292A9 9 0 0 1 24 22.708A9 9 0 0 1 24 9.292Z"
        fill="#FF5F00"
      />
    </svg>
  );
}

function AmexMark() {
  return (
    <svg viewBox="0 0 48 32" className="block size-full" aria-hidden="true">
      <rect x="4" y="6" width="40" height="20" rx="3" fill="#006FCF" />
      <text
        x="24"
        y="19.5"
        textAnchor="middle"
        fontFamily="Helvetica, Arial, sans-serif"
        fontSize="8"
        fontWeight="700"
        letterSpacing="0.3"
        fill="#ffffff"
      >
        AMEX
      </text>
    </svg>
  );
}

function PayPalMark() {
  /*
   * The wordmark's two blues, set as two text runs. Reproduced as type rather
   * than as the double-P device: the device is the part of the mark with the
   * tightest construction rules, and an approximation of it reads as a forgery
   * in a way that the wordmark does not.
   */
  return (
    <svg viewBox="0 0 48 32" className="block size-full" aria-hidden="true">
      <text
        x="24"
        y="20.5"
        textAnchor="middle"
        fontFamily="Helvetica, Arial, sans-serif"
        fontSize="11"
        fontStyle="italic"
        fontWeight="700"
      >
        <tspan fill="#003087">Pay</tspan>
        <tspan fill="#009CDE">Pal</tspan>
      </text>
    </svg>
  );
}

function SecureMark() {
  /*
   * 3-D Secure is a PROTOCOL, not a brand with a consumer mark of its own —
   * the branded forms are Visa Secure and Mastercard ID Check. So this is set
   * as plain type with a lock, which is accurate and needs nobody's licence.
   *
   * It is a true claim about this integration: PayPal's advanced card fields
   * run the challenge, which is the "abandoned verification challenge" that
   * `CardFields` already handles as a rejection path.
   */
  return (
    <svg viewBox="0 0 68 32" className="block size-full" aria-hidden="true">
      <g
        fill="none"
        stroke="#1f2937"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="6" y="15" width="9" height="7" rx="1.5" />
        <path d="M8 15v-2a2.5 2.5 0 0 1 5 0v2" />
      </g>
      <text
        x="42"
        y="21"
        textAnchor="middle"
        fontFamily="Helvetica, Arial, sans-serif"
        fontSize="7.5"
        fontWeight="700"
        fill="#1f2937"
      >
        3-D SECURE
      </text>
    </svg>
  );
}

/** The padlock beside the heading. Inherits its colour from the text. */
function LockIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
