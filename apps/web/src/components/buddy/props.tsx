import type { BuddyMood } from './Buddy';

/*
 * What every buddy holds or stands beside, drawn on the shared 140×140 canvas
 * so any character's body lines up with them. Their motion keys off the
 * buddy's `group/buddy` and `data-mood`.
 */

const REST = 'M40 82 Q30 90 28 98';
const REST_RIGHT = 'M100 82 Q110 90 112 98';
const WAVE_RIGHT = 'M100 80 Q114 70 116 56';

/** Each mood's arm pose — left, right — as SVG paths. */
export const ARMS: Record<BuddyMood, readonly [string, string]> = {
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

export function DocumentBox() {
  return (
    <g>
      <rect
        className="fill-(--buddy-card)"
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
        className="stroke-[color-mix(in_oklab,var(--buddy-card)_70%,#000)] stroke-2"
        d="M42 100 H98"
      />
    </g>
  );
}

export function Notepad() {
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
        className="fill-(--color-accent) group-data-[mood=writing]/buddy:origin-[0%_50%]! group-data-[mood=writing]/buddy:animate-buddy-write group-data-[mood=working]/buddy:origin-[0%_50%]! group-data-[mood=working]/buddy:animate-buddy-write"
        x="33"
        y="93"
        width="22"
        height="2.5"
        rx="1.25"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=writing]/buddy:origin-[0%_50%]! group-data-[mood=writing]/buddy:animate-buddy-write group-data-[mood=working]/buddy:origin-[0%_50%]! group-data-[mood=working]/buddy:animate-buddy-write [animation-delay:0.3s]"
        x="33"
        y="99"
        width="28"
        height="2.5"
        rx="1.25"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=writing]/buddy:origin-[0%_50%]! group-data-[mood=writing]/buddy:animate-buddy-write group-data-[mood=working]/buddy:origin-[0%_50%]! group-data-[mood=working]/buddy:animate-buddy-write [animation-delay:0.6s]"
        x="33"
        y="105"
        width="18"
        height="2.5"
        rx="1.25"
      />
      {/* In the right hand, tip on the pad. Drawn, not rotated: a `transform`
          attribute would pick up the shared transform-origin below. */}
      <g className="group-data-[mood=writing]/buddy:animate-buddy-scribble">
        <path
          className="fill-none stroke-[#f4b740] stroke-[4.5]"
          d="M68 104 L82 88"
        />
        <path
          className="fill-(--buddy-ink)"
          d="M69.9 105.6 L66.1 102.4 L64.7 107.8 Z"
        />
      </g>
    </g>
  );
}

export function ThoughtBubble() {
  return (
    <g>
      <circle
        className="fill-(--color-surface) stroke-(--color-border-strong) stroke-[1.5] group-data-[mood=thinking]/buddy:animate-buddy-dot"
        cx="104"
        cy="34"
        r="3"
      />
      <circle
        className="fill-(--color-surface) stroke-(--color-border-strong) stroke-[1.5] group-data-[mood=thinking]/buddy:animate-buddy-dot [animation-delay:0.2s]"
        cx="113"
        cy="24"
        r="4.5"
      />
      <circle
        className="fill-(--color-surface) stroke-(--color-border-strong) stroke-[1.5] group-data-[mood=thinking]/buddy:animate-buddy-dot [animation-delay:0.4s]"
        cx="124"
        cy="12"
        r="6"
      />
    </g>
  );
}

export function Laptop() {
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
        className="fill-(--color-accent) group-data-[mood=typing]/buddy:origin-[0%_50%]! group-data-[mood=typing]/buddy:animate-buddy-write-fast group-data-[mood=office]/buddy:origin-[0%_50%]! group-data-[mood=office]/buddy:animate-buddy-write-fast"
        x="51"
        y="96"
        width="24"
        height="3"
        rx="1.5"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=typing]/buddy:origin-[0%_50%]! group-data-[mood=typing]/buddy:animate-buddy-write-fast group-data-[mood=office]/buddy:origin-[0%_50%]! group-data-[mood=office]/buddy:animate-buddy-write-fast [animation-delay:0.5s]"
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

export function Page() {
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
        className="fill-(--color-accent) group-data-[mood=writing]/buddy:origin-[0%_50%]! group-data-[mood=writing]/buddy:animate-buddy-write group-data-[mood=working]/buddy:origin-[0%_50%]! group-data-[mood=working]/buddy:animate-buddy-write"
        x="109"
        y="71"
        width="14"
        height="3"
        rx="1.5"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=writing]/buddy:origin-[0%_50%]! group-data-[mood=writing]/buddy:animate-buddy-write group-data-[mood=working]/buddy:origin-[0%_50%]! group-data-[mood=working]/buddy:animate-buddy-write [animation-delay:0.3s]"
        x="109"
        y="78"
        width="18"
        height="2.5"
        rx="1.25"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=writing]/buddy:origin-[0%_50%]! group-data-[mood=writing]/buddy:animate-buddy-write group-data-[mood=working]/buddy:origin-[0%_50%]! group-data-[mood=working]/buddy:animate-buddy-write [animation-delay:0.6s]"
        x="109"
        y="84"
        width="16"
        height="2.5"
        rx="1.25"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=writing]/buddy:origin-[0%_50%]! group-data-[mood=writing]/buddy:animate-buddy-write group-data-[mood=working]/buddy:origin-[0%_50%]! group-data-[mood=working]/buddy:animate-buddy-write [animation-delay:0.9s]"
        x="109"
        y="90"
        width="12"
        height="2.5"
        rx="1.25"
      />
    </g>
  );
}

export function Desk() {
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
        className="fill-(--color-accent) group-data-[mood=typing]/buddy:origin-[0%_50%]! group-data-[mood=typing]/buddy:animate-buddy-write-fast group-data-[mood=office]/buddy:origin-[0%_50%]! group-data-[mood=office]/buddy:animate-buddy-write-fast"
        x="104"
        y="71"
        width="18"
        height="3"
        rx="1.5"
      />
      <rect
        className="fill-(--color-accent) group-data-[mood=typing]/buddy:origin-[0%_50%]! group-data-[mood=typing]/buddy:animate-buddy-write-fast group-data-[mood=office]/buddy:origin-[0%_50%]! group-data-[mood=office]/buddy:animate-buddy-write-fast [animation-delay:0.5s]"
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
        className="fill-none stroke-(--color-border-strong) stroke-[2.5] [stroke-linecap:round] group-data-[mood=office]/buddy:animate-buddy-steam"
        d="M24 84 q-3 -5 0 -10"
      />
      <path
        className="fill-none stroke-(--color-border-strong) stroke-[2.5] [stroke-linecap:round] group-data-[mood=office]/buddy:animate-buddy-steam [animation-delay:0.7s]"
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
        className="fill-(--buddy-wood)"
        x="8"
        y="100"
        width="124"
        height="8"
        rx="3"
      />
      <rect
        className="fill-(--buddy-wood-dark)"
        x="16"
        y="108"
        width="108"
        height="26"
        rx="2"
      />
    </g>
  );
}

export function Sparks() {
  return (
    <g>
      <path
        className="fill-none stroke-(--color-accent) stroke-3 [stroke-linecap:round] group-data-[mood=celebrate]/buddy:animate-buddy-spark"
        d="M28 30v10M23 35h10"
      />
      <path
        className="fill-none stroke-(--color-accent) stroke-3 [stroke-linecap:round] group-data-[mood=celebrate]/buddy:animate-buddy-spark [animation-delay:0.3s]"
        d="M112 22v10M107 27h10"
      />
      <path
        className="fill-none stroke-(--color-accent) stroke-3 [stroke-linecap:round] group-data-[mood=celebrate]/buddy:animate-buddy-spark"
        d="M120 64v8M116 68h8"
      />
      <path
        className="fill-none stroke-(--color-accent) stroke-3 [stroke-linecap:round] group-data-[mood=celebrate]/buddy:animate-buddy-spark [animation-delay:0.3s]"
        d="M18 70v8M14 74h8"
      />
    </g>
  );
}
