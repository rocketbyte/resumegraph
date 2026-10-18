import { cn } from '@/lib/utils';
import './buddy.css';

/**
 * Avo, the product's buddy: an avocado that shows what the app is doing.
 *
 * - `idle`: breathes and blinks.
 * - `wave`: waves hello on an empty screen.
 * - `greeting`: a coach saying hello — sways, waves, a sparkle twinkles.
 * - `thinking`: reads, with a thought bubble — analysing a posting.
 * - `typing`: at a laptop — writing a resume or a letter.
 * - `writing`: pencil on a notepad, tongue out — taking notes, drafting.
 * - `working`: filling in a page beside it — building or processing a document.
 * - `hustle`: working hard — headband on, lifting a box of documents.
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

const REST = 'M40 82 Q30 90 28 98';
const REST_RIGHT = 'M100 82 Q110 90 112 98';
const WAVE_RIGHT = 'M100 80 Q114 70 116 56';

/** Each mood's arm pose — left, right — as SVG paths. */
const ARMS: Record<BuddyMood, readonly [string, string]> = {
  idle: [REST, REST_RIGHT],
  thinking: [REST, REST_RIGHT],
  wave: [REST, WAVE_RIGHT],
  greeting: ['M40 82 Q30 94 40 100', WAVE_RIGHT],
  typing: ['M40 84 Q36 100 46 114', 'M100 84 Q104 100 94 114'],
  writing: ['M40 84 Q32 96 38 104', 'M100 84 Q94 100 76 102'],
  working: [REST, 'M100 82 Q108 84 110 78'],
  hustle: ['M40 84 Q36 98 46 102', 'M100 84 Q104 98 94 102'],
  office: ['M40 84 Q36 96 44 100', 'M100 84 Q108 94 104 100'],
  celebrate: ['M40 80 Q28 70 26 56', 'M100 80 Q112 70 114 56'],
};

export interface BuddyProps {
  mood?: BuddyMood;
  /** Rendered width in px; the height follows. */
  size?: number;
  /** Announced name when the buddy is the only content; otherwise hidden. */
  label?: string;
  className?: string;
}

export function Buddy({
  mood = 'idle',
  size = 96,
  label,
  className,
}: BuddyProps) {
  const [leftArm, rightArm] = ARMS[mood];
  return (
    <svg
      viewBox="0 0 140 140"
      width={size}
      height={size}
      data-mood={mood}
      className={cn('buddy', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <ellipse className="buddy__shadow" cx="70" cy="132" rx="26" ry="4" />

      <g className="buddy__body">
        <ellipse className="buddy__foot" cx="58" cy="126" rx="8" ry="4" />
        <ellipse className="buddy__foot" cx="82" cy="126" rx="8" ry="4" />

        <path className="buddy__arm buddy__arm--left" d={leftArm} />
        {/* Writing reaches across the body, so that arm is drawn in front. */}
        {mood !== 'writing' && (
          <path className="buddy__arm buddy__arm--right" d={rightArm} />
        )}

        <path
          className="buddy__skin"
          d="M70 10C50 10 42 34 38 54C32 82 34 124 70 124C106 124 108 82 102 54C98 34 90 10 70 10Z"
        />
        <path
          className="buddy__flesh"
          d="M70 18C55 18 49 38 46 56C41 82 44 116 70 116C96 116 99 82 94 56C91 38 85 18 70 18Z"
        />
        <circle className="buddy__pit" cx="70" cy="90" r="16" />
        <circle className="buddy__pit-shine" cx="64" cy="84" r="4" />

        {mood === 'hustle' && <Headband />}
        <Face mood={mood} />

        {/* What Avo holds moves with it. */}
        {mood === 'hustle' && <DocumentBox />}
        {mood === 'writing' && (
          <>
            <Notepad />
            <path className="buddy__arm buddy__arm--right" d={rightArm} />
          </>
        )}
      </g>

      {mood === 'greeting' && (
        <g className="buddy__hello">
          {/* Motion lines beside the waving hand, and a twinkle above it. */}
          <path className="buddy__hello-line" d="M122 46 q5 5 2 12" />
          <path className="buddy__hello-line" d="M128 40 q7 8 3 18" />
          <path
            className="buddy__twinkle"
            d="M104 14 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 z"
          />
        </g>
      )}
      {mood === 'hustle' && (
        <path
          className="buddy__sweat"
          d="M104 36c0 0-5 6-5 9a5 5 0 0 0 10 0c0-3-5-9-5-9z"
        />
      )}
      {mood === 'thinking' && <ThoughtBubble />}
      {mood === 'typing' && <Laptop />}
      {mood === 'working' && <Page />}
      {mood === 'office' && <Desk />}
      {mood === 'celebrate' && <Sparks />}
    </svg>
  );
}

function Face({ mood }: { mood: BuddyMood }) {
  return (
    <g className="buddy__face">
      <ellipse className="buddy__cheek" cx="52" cy="64" rx="4.5" ry="2.6" />
      <ellipse className="buddy__cheek" cx="88" cy="64" rx="4.5" ry="2.6" />
      <g className="buddy__eyes">
        {mood === 'greeting' ? (
          <>
            {/* Smiling eyes: closed arcs. */}
            <path className="buddy__eye-arc" d="M56 57 Q60 51 64 57" />
            <path className="buddy__eye-arc" d="M76 57 Q80 51 84 57" />
          </>
        ) : (
          <>
            <ellipse className="buddy__eye" cx="60" cy="56" rx="3.4" ry="4" />
            <ellipse className="buddy__eye" cx="80" cy="56" rx="3.4" ry="4" />
          </>
        )}
      </g>
      {mood === 'hustle' && (
        <>
          <path className="buddy__brow" d="M54 47 L64 50" />
          <path className="buddy__brow" d="M86 47 L76 50" />
        </>
      )}
      {mood === 'celebrate' || mood === 'greeting' ? (
        <path className="buddy__grin" d="M62 64 Q70 76 78 64 Z" />
      ) : mood === 'hustle' ? (
        <path className="buddy__smile" d="M64 67 L76 67" />
      ) : (
        <path className="buddy__smile" d="M63 65 Q70 71 77 65" />
      )}
      {mood === 'writing' && (
        <ellipse className="buddy__tongue" cx="73" cy="69.5" rx="2.6" ry="2" />
      )}
    </g>
  );
}

function Headband() {
  return (
    <g className="buddy__headband">
      <path d="M44 37 Q70 32 96 37 L98 45 Q70 40 42 45 Z" />
      <path className="buddy__headband-tail" d="M96 40 l13 -6 M96 43 l13 4" />
    </g>
  );
}

function DocumentBox() {
  return (
    <g className="buddy__box">
      <rect
        className="buddy__box-side"
        x="42"
        y="90"
        width="56"
        height="30"
        rx="3"
      />
      <rect
        className="buddy__box-paper"
        x="48"
        y="84"
        width="20"
        height="10"
        rx="1.5"
      />
      <rect
        className="buddy__box-paper"
        x="66"
        y="82"
        width="22"
        height="12"
        rx="1.5"
      />
      <path className="buddy__box-tape" d="M42 100 H98" />
    </g>
  );
}

function Notepad() {
  return (
    <g className="buddy__notepad">
      <rect
        className="buddy__page"
        x="28"
        y="86"
        width="40"
        height="32"
        rx="3"
      />
      <rect
        className="buddy__page-line"
        x="33"
        y="93"
        width="22"
        height="2.5"
        rx="1.25"
      />
      <rect
        className="buddy__page-line"
        x="33"
        y="99"
        width="28"
        height="2.5"
        rx="1.25"
      />
      <rect
        className="buddy__page-line"
        x="33"
        y="105"
        width="18"
        height="2.5"
        rx="1.25"
      />
      {/* In the right hand, tip on the pad. Drawn, not rotated: a `transform`
          attribute would pick up the shared transform-origin below. */}
      <g className="buddy__pencil">
        <path className="buddy__pencil-body" d="M68 104 L82 88" />
        <path
          className="buddy__pencil-tip"
          d="M69.9 105.6 L66.1 102.4 L64.7 107.8 Z"
        />
      </g>
    </g>
  );
}

function ThoughtBubble() {
  return (
    <g className="buddy__thought">
      <circle cx="104" cy="34" r="3" />
      <circle cx="113" cy="24" r="4.5" />
      <circle cx="124" cy="12" r="6" />
    </g>
  );
}

function Laptop() {
  return (
    <g className="buddy__laptop">
      <rect
        className="buddy__screen"
        x="44"
        y="88"
        width="52"
        height="28"
        rx="4"
      />
      <rect
        className="buddy__screen-line"
        x="51"
        y="96"
        width="24"
        height="3"
        rx="1.5"
      />
      <rect
        className="buddy__screen-line"
        x="51"
        y="103"
        width="34"
        height="3"
        rx="1.5"
      />
      <rect
        className="buddy__keyboard"
        x="36"
        y="116"
        width="68"
        height="7"
        rx="3"
      />
    </g>
  );
}

function Page() {
  return (
    <g className="buddy__side-page">
      <rect
        className="buddy__page"
        x="104"
        y="64"
        width="28"
        height="36"
        rx="4"
      />
      <rect
        className="buddy__page-line"
        x="109"
        y="71"
        width="14"
        height="3"
        rx="1.5"
      />
      <rect
        className="buddy__page-line"
        x="109"
        y="78"
        width="18"
        height="2.5"
        rx="1.25"
      />
      <rect
        className="buddy__page-line"
        x="109"
        y="84"
        width="16"
        height="2.5"
        rx="1.25"
      />
      <rect
        className="buddy__page-line"
        x="109"
        y="90"
        width="12"
        height="2.5"
        rx="1.25"
      />
    </g>
  );
}

function Desk() {
  return (
    <g className="buddy__desk">
      <rect
        className="buddy__screen"
        x="98"
        y="64"
        width="38"
        height="28"
        rx="3"
      />
      <rect
        className="buddy__screen-line"
        x="104"
        y="71"
        width="18"
        height="3"
        rx="1.5"
      />
      <rect
        className="buddy__screen-line"
        x="104"
        y="78"
        width="26"
        height="3"
        rx="1.5"
      />
      <rect className="buddy__keyboard" x="113" y="92" width="8" height="8" />
      <path className="buddy__steam" d="M24 84 q-3 -5 0 -10" />
      <path className="buddy__steam" d="M30 84 q3 -5 0 -10" />
      <rect
        className="buddy__mug"
        x="20"
        y="88"
        width="14"
        height="12"
        rx="2.5"
      />
      <path className="buddy__mug-handle" d="M34 91 q5 0 5 4 q0 4 -5 4" />
      <rect
        className="buddy__desk-top"
        x="8"
        y="100"
        width="124"
        height="8"
        rx="3"
      />
      <rect
        className="buddy__desk-front"
        x="16"
        y="108"
        width="108"
        height="26"
        rx="2"
      />
    </g>
  );
}

function Sparks() {
  return (
    <g className="buddy__sparks">
      <path className="buddy__spark" d="M28 30v10M23 35h10" />
      <path className="buddy__spark" d="M112 22v10M107 27h10" />
      <path className="buddy__spark" d="M120 64v8M116 68h8" />
      <path className="buddy__spark" d="M18 70v8M14 74h8" />
    </g>
  );
}
