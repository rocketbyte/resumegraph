import { cn } from '@/lib/utils';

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
      className={cn(
        'group/avo flex-none overflow-visible [--avo-band:#e5484d] [--avo-card:#d6a46c] [--avo-cheek:#f2958f] [--avo-flesh:#d4e88a] [--avo-ink:#2b2a26] [--avo-pit:#a86f3d] [--avo-skin-dark:#2f6230] [--avo-skin:#3f7d3a] [--avo-wood-dark:#a2703f] [--avo-wood:#c08a57] [&_*]:origin-center [&_*]:[transform-box:fill-box] motion-reduce:animate-none! motion-reduce:[&_*]:animate-none!',
        className,
      )}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <ellipse
        className="fill-[color-mix(in_oklab,var(--color-text)_12%,transparent)] group-data-[mood=hustle]/avo:animate-buddy-shadow group-data-[mood=celebrate]/avo:animate-buddy-shadow-bounce group-data-[mood=office]/avo:hidden"
        cx="70"
        cy="132"
        rx="26"
        ry="4"
      />

      <g className="origin-[50%_100%]! animate-buddy-breathe group-data-[mood=greeting]/avo:animate-buddy-sway group-data-[mood=hustle]/avo:animate-buddy-lift group-data-[mood=celebrate]/avo:animate-buddy-jump">
        <ellipse
          className="fill-(--avo-skin-dark)"
          cx="58"
          cy="126"
          rx="8"
          ry="4"
        />
        <ellipse
          className="fill-(--avo-skin-dark)"
          cx="82"
          cy="126"
          rx="8"
          ry="4"
        />

        <path
          className="fill-none stroke-(--avo-skin-dark) stroke-6 [stroke-linecap:round] group-data-[mood=typing]/avo:animate-buddy-tap-fast"
          d={leftArm}
        />
        {/* Writing reaches across the body, so that arm is drawn in front. */}
        {mood !== 'writing' && (
          <path
            className="fill-none stroke-(--avo-skin-dark) stroke-6 [stroke-linecap:round] group-data-[mood=wave]/avo:origin-[0%_100%]! group-data-[mood=wave]/avo:animate-buddy-wave group-data-[mood=greeting]/avo:origin-[0%_100%]! group-data-[mood=greeting]/avo:animate-buddy-wave group-data-[mood=typing]/avo:animate-buddy-tap-fast-reverse group-data-[mood=working]/avo:animate-buddy-tap group-data-[mood=office]/avo:animate-buddy-tap-office"
            d={rightArm}
          />
        )}

        <path
          className="fill-(--avo-skin)"
          d="M70 10C50 10 42 34 38 54C32 82 34 124 70 124C106 124 108 82 102 54C98 34 90 10 70 10Z"
        />
        <path
          className="fill-(--avo-flesh)"
          d="M70 18C55 18 49 38 46 56C41 82 44 116 70 116C96 116 99 82 94 56C91 38 85 18 70 18Z"
        />
        <circle className="fill-(--avo-pit)" cx="70" cy="90" r="16" />
        <circle className="fill-white opacity-35" cx="64" cy="84" r="4" />

        {mood === 'hustle' && <Headband />}
        <Face mood={mood} />

        {/* What Avo holds moves with it. */}
        {mood === 'hustle' && <DocumentBox />}
        {mood === 'writing' && (
          <>
            <Notepad />
            <path
              className="fill-none stroke-(--avo-skin-dark) stroke-6 [stroke-linecap:round] group-data-[mood=wave]/avo:origin-[0%_100%]! group-data-[mood=wave]/avo:animate-buddy-wave group-data-[mood=greeting]/avo:origin-[0%_100%]! group-data-[mood=greeting]/avo:animate-buddy-wave group-data-[mood=typing]/avo:animate-buddy-tap-fast-reverse group-data-[mood=working]/avo:animate-buddy-tap group-data-[mood=office]/avo:animate-buddy-tap-office"
              d={rightArm}
            />
          </>
        )}
      </g>

      {mood === 'greeting' && (
        <g>
          {/* Motion lines beside the waving hand, and a twinkle above it. */}
          <path
            className="fill-none stroke-(--avo-skin-dark) stroke-[2.5] [stroke-linecap:round] group-data-[mood=greeting]/avo:animate-buddy-hello"
            d="M122 46 q5 5 2 12"
          />
          <path
            className="fill-none stroke-(--avo-skin-dark) stroke-[2.5] [stroke-linecap:round] group-data-[mood=greeting]/avo:animate-buddy-hello [animation-delay:0.15s]"
            d="M128 40 q7 8 3 18"
          />
          <path
            className="fill-[#f4b740] group-data-[mood=greeting]/avo:animate-buddy-twinkle"
            d="M104 14 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 z"
          />
        </g>
      )}
      {mood === 'hustle' && (
        <path
          className="fill-[#7cc3f2] group-data-[mood=hustle]/avo:animate-buddy-sweat"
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
    <g>
      <ellipse
        className="fill-(--avo-cheek) opacity-55"
        cx="52"
        cy="64"
        rx="4.5"
        ry="2.6"
      />
      <ellipse
        className="fill-(--avo-cheek) opacity-55"
        cx="88"
        cy="64"
        rx="4.5"
        ry="2.6"
      />
      <g className="animate-buddy-blink group-data-[mood=greeting]/avo:animate-none group-data-[mood=hustle]/avo:animate-none group-data-[mood=thinking]/avo:[translate:3px_-3px] group-data-[mood=typing]/avo:[translate:0_3px] group-data-[mood=writing]/avo:[translate:-3px_3px] group-data-[mood=working]/avo:[translate:4px_0] group-data-[mood=office]/avo:[translate:4px_1px]">
        {mood === 'greeting' ? (
          <>
            {/* Smiling eyes: closed arcs. */}
            <path
              className="fill-none stroke-(--avo-ink) stroke-[2.6] [stroke-linecap:round]"
              d="M56 57 Q60 51 64 57"
            />
            <path
              className="fill-none stroke-(--avo-ink) stroke-[2.6] [stroke-linecap:round]"
              d="M76 57 Q80 51 84 57"
            />
          </>
        ) : (
          <>
            <ellipse
              className="fill-(--avo-ink)"
              cx="60"
              cy="56"
              rx="3.4"
              ry="4"
            />
            <ellipse
              className="fill-(--avo-ink)"
              cx="80"
              cy="56"
              rx="3.4"
              ry="4"
            />
          </>
        )}
      </g>
      {mood === 'hustle' && (
        <>
          <path
            className="fill-none stroke-(--avo-ink) stroke-[2.6] [stroke-linecap:round]"
            d="M54 47 L64 50"
          />
          <path
            className="fill-none stroke-(--avo-ink) stroke-[2.6] [stroke-linecap:round]"
            d="M86 47 L76 50"
          />
        </>
      )}
      {mood === 'celebrate' || mood === 'greeting' ? (
        <path className="fill-(--avo-ink)" d="M62 64 Q70 76 78 64 Z" />
      ) : mood === 'hustle' ? (
        <path
          className="fill-none stroke-(--avo-ink) stroke-[2.6] [stroke-linecap:round]"
          d="M64 67 L76 67"
        />
      ) : (
        <path
          className="fill-none stroke-(--avo-ink) stroke-[2.6] [stroke-linecap:round]"
          d="M63 65 Q70 71 77 65"
        />
      )}
      {mood === 'writing' && (
        <ellipse className="fill-[#e86f7a]" cx="73" cy="69.5" rx="2.6" ry="2" />
      )}
    </g>
  );
}

function Headband() {
  return (
    <g className="[&>path:first-child]:fill-(--avo-band)">
      <path d="M44 37 Q70 32 96 37 L98 45 Q70 40 42 45 Z" />
      <path
        className="fill-none stroke-(--avo-band) stroke-3 [stroke-linecap:round]"
        d="M96 40 l13 -6 M96 43 l13 4"
      />
    </g>
  );
}

function DocumentBox() {
  return (
    <g>
      <rect
        className="fill-(--avo-card)"
        x="42"
        y="90"
        width="56"
        height="30"
        rx="3"
      />
      <rect
        className="fill-(--color-surface) stroke-(--color-border-strong) stroke-[1.5]"
        x="48"
        y="84"
        width="20"
        height="10"
        rx="1.5"
      />
      <rect
        className="fill-(--color-surface) stroke-(--color-border-strong) stroke-[1.5]"
        x="66"
        y="82"
        width="22"
        height="12"
        rx="1.5"
      />
      <path
        className="stroke-[color-mix(in_oklab,var(--avo-card)_70%,#000)] stroke-2"
        d="M42 100 H98"
      />
    </g>
  );
}

function Notepad() {
  return (
    <g>
      <rect
        className="fill-(--color-surface) stroke-(--color-border-strong) stroke-[1.5]"
        x="28"
        y="86"
        width="40"
        height="32"
        rx="3"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=writing]/avo:origin-[0%_50%]! group-data-[mood=writing]/avo:animate-buddy-write group-data-[mood=working]/avo:origin-[0%_50%]! group-data-[mood=working]/avo:animate-buddy-write"
        x="33"
        y="93"
        width="22"
        height="2.5"
        rx="1.25"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=writing]/avo:origin-[0%_50%]! group-data-[mood=writing]/avo:animate-buddy-write group-data-[mood=working]/avo:origin-[0%_50%]! group-data-[mood=working]/avo:animate-buddy-write [animation-delay:0.3s]"
        x="33"
        y="99"
        width="28"
        height="2.5"
        rx="1.25"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=writing]/avo:origin-[0%_50%]! group-data-[mood=writing]/avo:animate-buddy-write group-data-[mood=working]/avo:origin-[0%_50%]! group-data-[mood=working]/avo:animate-buddy-write [animation-delay:0.6s]"
        x="33"
        y="105"
        width="18"
        height="2.5"
        rx="1.25"
      />
      {/* In the right hand, tip on the pad. Drawn, not rotated: a `transform`
          attribute would pick up the shared transform-origin below. */}
      <g className="group-data-[mood=writing]/avo:animate-buddy-scribble">
        <path
          className="fill-none stroke-[#f4b740] stroke-[4.5]"
          d="M68 104 L82 88"
        />
        <path
          className="fill-(--avo-ink)"
          d="M69.9 105.6 L66.1 102.4 L64.7 107.8 Z"
        />
      </g>
    </g>
  );
}

function ThoughtBubble() {
  return (
    <g>
      <circle
        className="fill-(--color-surface) stroke-(--color-border-strong) stroke-[1.5] group-data-[mood=thinking]/avo:animate-buddy-dot"
        cx="104"
        cy="34"
        r="3"
      />
      <circle
        className="fill-(--color-surface) stroke-(--color-border-strong) stroke-[1.5] group-data-[mood=thinking]/avo:animate-buddy-dot [animation-delay:0.2s]"
        cx="113"
        cy="24"
        r="4.5"
      />
      <circle
        className="fill-(--color-surface) stroke-(--color-border-strong) stroke-[1.5] group-data-[mood=thinking]/avo:animate-buddy-dot [animation-delay:0.4s]"
        cx="124"
        cy="12"
        r="6"
      />
    </g>
  );
}

function Laptop() {
  return (
    <g>
      <rect
        className="fill-(--color-brand-ink)"
        x="44"
        y="88"
        width="52"
        height="28"
        rx="4"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=typing]/avo:origin-[0%_50%]! group-data-[mood=typing]/avo:animate-buddy-write-fast group-data-[mood=office]/avo:origin-[0%_50%]! group-data-[mood=office]/avo:animate-buddy-write-fast"
        x="51"
        y="96"
        width="24"
        height="3"
        rx="1.5"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=typing]/avo:origin-[0%_50%]! group-data-[mood=typing]/avo:animate-buddy-write-fast group-data-[mood=office]/avo:origin-[0%_50%]! group-data-[mood=office]/avo:animate-buddy-write-fast [animation-delay:0.5s]"
        x="51"
        y="103"
        width="34"
        height="3"
        rx="1.5"
      />
      <rect
        className="fill-(--color-border-strong)"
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
    <g>
      <rect
        className="fill-(--color-surface) stroke-(--color-border-strong) stroke-[1.5]"
        x="104"
        y="64"
        width="28"
        height="36"
        rx="4"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=writing]/avo:origin-[0%_50%]! group-data-[mood=writing]/avo:animate-buddy-write group-data-[mood=working]/avo:origin-[0%_50%]! group-data-[mood=working]/avo:animate-buddy-write"
        x="109"
        y="71"
        width="14"
        height="3"
        rx="1.5"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=writing]/avo:origin-[0%_50%]! group-data-[mood=writing]/avo:animate-buddy-write group-data-[mood=working]/avo:origin-[0%_50%]! group-data-[mood=working]/avo:animate-buddy-write [animation-delay:0.3s]"
        x="109"
        y="78"
        width="18"
        height="2.5"
        rx="1.25"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=writing]/avo:origin-[0%_50%]! group-data-[mood=writing]/avo:animate-buddy-write group-data-[mood=working]/avo:origin-[0%_50%]! group-data-[mood=working]/avo:animate-buddy-write [animation-delay:0.6s]"
        x="109"
        y="84"
        width="16"
        height="2.5"
        rx="1.25"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=writing]/avo:origin-[0%_50%]! group-data-[mood=writing]/avo:animate-buddy-write group-data-[mood=working]/avo:origin-[0%_50%]! group-data-[mood=working]/avo:animate-buddy-write [animation-delay:0.9s]"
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
    <g>
      <rect
        className="fill-(--color-brand-ink)"
        x="98"
        y="64"
        width="38"
        height="28"
        rx="3"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=typing]/avo:origin-[0%_50%]! group-data-[mood=typing]/avo:animate-buddy-write-fast group-data-[mood=office]/avo:origin-[0%_50%]! group-data-[mood=office]/avo:animate-buddy-write-fast"
        x="104"
        y="71"
        width="18"
        height="3"
        rx="1.5"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=typing]/avo:origin-[0%_50%]! group-data-[mood=typing]/avo:animate-buddy-write-fast group-data-[mood=office]/avo:origin-[0%_50%]! group-data-[mood=office]/avo:animate-buddy-write-fast [animation-delay:0.5s]"
        x="104"
        y="78"
        width="26"
        height="3"
        rx="1.5"
      />
      <rect
        className="fill-(--color-border-strong)"
        x="113"
        y="92"
        width="8"
        height="8"
      />
      <path
        className="fill-none stroke-(--color-border-strong) stroke-[2.5] [stroke-linecap:round] group-data-[mood=office]/avo:animate-buddy-steam"
        d="M24 84 q-3 -5 0 -10"
      />
      <path
        className="fill-none stroke-(--color-border-strong) stroke-[2.5] [stroke-linecap:round] group-data-[mood=office]/avo:animate-buddy-steam [animation-delay:0.7s]"
        d="M30 84 q3 -5 0 -10"
      />
      <rect
        className="fill-(--color-accent)"
        x="20"
        y="88"
        width="14"
        height="12"
        rx="2.5"
      />
      <path
        className="fill-none stroke-(--color-accent) stroke-[2.5] [stroke-linecap:round]"
        d="M34 91 q5 0 5 4 q0 4 -5 4"
      />
      <rect
        className="fill-(--avo-wood)"
        x="8"
        y="100"
        width="124"
        height="8"
        rx="3"
      />
      <rect
        className="fill-(--avo-wood-dark)"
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
    <g>
      <path
        className="fill-none stroke-(--color-accent) stroke-3 [stroke-linecap:round] group-data-[mood=celebrate]/avo:animate-buddy-spark"
        d="M28 30v10M23 35h10"
      />
      <path
        className="fill-none stroke-(--color-accent) stroke-3 [stroke-linecap:round] group-data-[mood=celebrate]/avo:animate-buddy-spark [animation-delay:0.3s]"
        d="M112 22v10M107 27h10"
      />
      <path
        className="fill-none stroke-(--color-accent) stroke-3 [stroke-linecap:round] group-data-[mood=celebrate]/avo:animate-buddy-spark"
        d="M120 64v8M116 68h8"
      />
      <path
        className="fill-none stroke-(--color-accent) stroke-3 [stroke-linecap:round] group-data-[mood=celebrate]/avo:animate-buddy-spark [animation-delay:0.3s]"
        d="M18 70v8M14 74h8"
      />
    </g>
  );
}
