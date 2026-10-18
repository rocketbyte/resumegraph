import { cn } from '@/lib/utils';
import type { BuddyMood, BuddyProps } from './Buddy';
import {
  ARMS,
  DocumentBox,
  Desk,
  Laptop,
  Notepad,
  Page,
  Sparks,
  ThoughtBubble,
} from './props';

/**
 * A mole in velvet fur with a pink nose and paws, dressed like a person: round
 * glasses always, and per mood headphones, a bow tie, a necktie, a miner's hard
 * hat with its lamp, or a party hat. Moods and props are `Buddy`'s.
 */
export function Mole({
  mood = 'idle',
  size = 96,
  label,
  className,
}: BuddyProps) {
  const [leftArm, rightArm] = ARMS[mood];
  const rightArmNode = (
    <Arm
      d={rightArm}
      className="group-data-[mood=wave]/buddy:origin-[0%_100%]! group-data-[mood=wave]/buddy:animate-buddy-wave group-data-[mood=greeting]/buddy:origin-[0%_100%]! group-data-[mood=greeting]/buddy:animate-buddy-wave group-data-[mood=typing]/buddy:animate-buddy-tap-fast-reverse group-data-[mood=working]/buddy:animate-buddy-tap group-data-[mood=office]/buddy:animate-buddy-tap-office"
    />
  );
  return (
    <svg
      viewBox="0 0 140 140"
      width={size}
      height={size}
      data-mood={mood}
      className={cn(
        'group/buddy flex-none overflow-visible [--buddy-card:#d6a46c] [--buddy-ink:#2b2a26] [--buddy-limb:#5a4336] [--buddy-wood-dark:#a2703f] [--buddy-wood:#c08a57] [--mole-belly:#c9a690] [--mole-cheek:#f2958f] [--mole-fur:#6f5446] [--mole-hat:#f4b740] [--mole-muzzle:#dcbca8] [--mole-nose:#ec7f93] [--mole-paw:#f3aab3] [&_*]:origin-center [&_*]:[transform-box:fill-box] motion-reduce:animate-none! motion-reduce:[&_*]:animate-none!',
        className,
      )}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <ellipse
        className="fill-[color-mix(in_oklab,var(--color-text)_12%,transparent)] group-data-[mood=hustle]/buddy:animate-buddy-shadow group-data-[mood=celebrate]/buddy:animate-buddy-shadow-bounce group-data-[mood=office]/buddy:hidden"
        cx="70"
        cy="132"
        rx="26"
        ry="4"
      />

      <g className="origin-[50%_100%]! animate-buddy-breathe group-data-[mood=greeting]/buddy:animate-buddy-sway group-data-[mood=hustle]/buddy:animate-buddy-lift group-data-[mood=celebrate]/buddy:animate-buddy-jump">
        <ellipse className="fill-(--mole-paw)" cx="58" cy="126" rx="8" ry="4" />
        <ellipse className="fill-(--mole-paw)" cx="82" cy="126" rx="8" ry="4" />

        <Arm
          d={leftArm}
          className="group-data-[mood=typing]/buddy:animate-buddy-tap-fast"
        />
        {/* Writing reaches across the body, so that arm is drawn in front. */}
        {mood !== 'writing' && rightArmNode}

        <circle className="fill-(--buddy-limb)" cx="47" cy="32" r="5" />
        <circle className="fill-(--buddy-limb)" cx="93" cy="32" r="5" />
        <path
          className="fill-(--mole-fur)"
          d="M70 16C46 16 36 40 34 62C31 94 40 124 70 124C100 124 109 94 106 62C104 40 94 16 70 16Z"
        />
        <ellipse
          className="fill-(--mole-belly)"
          cx="70"
          cy="98"
          rx="23"
          ry="23"
        />
        <path
          className="fill-none stroke-(--buddy-limb) stroke-[2.5] [stroke-linecap:round]"
          d="M63 19 q3 -6 7 -1 q4 -5 7 1"
        />

        {mood === 'typing' && <Headphones />}
        <Face mood={mood} />
        {mood === 'greeting' && <BowTie />}
        {mood === 'office' && <Necktie />}
        {mood === 'hustle' && <HardHat />}
        {mood === 'celebrate' && <PartyHat />}

        {/* What the mole holds moves with it. */}
        {mood === 'hustle' && <DocumentBox />}
        {mood === 'writing' && (
          <>
            <Notepad />
            {rightArmNode}
          </>
        )}
      </g>

      {mood === 'greeting' && (
        <g>
          {/* Motion lines beside the waving paw, and a twinkle above it. */}
          <path
            className="fill-none stroke-(--buddy-limb) stroke-[2.5] [stroke-linecap:round] group-data-[mood=greeting]/buddy:animate-buddy-hello"
            d="M122 46 q5 5 2 12"
          />
          <path
            className="fill-none stroke-(--buddy-limb) stroke-[2.5] [stroke-linecap:round] group-data-[mood=greeting]/buddy:animate-buddy-hello [animation-delay:0.15s]"
            d="M128 40 q7 8 3 18"
          />
          <path
            className="fill-[#f4b740] group-data-[mood=greeting]/buddy:animate-buddy-twinkle"
            d="M104 14 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 z"
          />
        </g>
      )}
      {mood === 'hustle' && (
        <path
          className="fill-[#7cc3f2] group-data-[mood=hustle]/buddy:animate-buddy-sweat"
          d="M104 40c0 0-5 6-5 9a5 5 0 0 0 10 0c0-3-5-9-5-9z"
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

/** An arm in fur ending in a pink paw, posed and animated as one piece. */
function Arm({ d, className }: { d: string; className?: string }) {
  const [x, y] = d.trim().split(/\s+/).slice(-2).map(Number);
  return (
    <g className={className}>
      <path
        className="fill-none stroke-(--buddy-limb) stroke-6 [stroke-linecap:round]"
        d={d}
      />
      <circle className="fill-(--mole-paw)" cx={x} cy={y} r="4.5" />
    </g>
  );
}

function Face({ mood }: { mood: BuddyMood }) {
  return (
    <g>
      <ellipse
        className="fill-(--mole-cheek) opacity-55"
        cx="49"
        cy="67"
        rx="4.5"
        ry="2.6"
      />
      <ellipse
        className="fill-(--mole-cheek) opacity-55"
        cx="91"
        cy="67"
        rx="4.5"
        ry="2.6"
      />
      <g className="animate-buddy-blink group-data-[mood=greeting]/buddy:animate-none group-data-[mood=hustle]/buddy:animate-none group-data-[mood=thinking]/buddy:[translate:2px_-2px] group-data-[mood=typing]/buddy:[translate:0_2px] group-data-[mood=writing]/buddy:[translate:-2px_2px] group-data-[mood=working]/buddy:[translate:2px_0] group-data-[mood=office]/buddy:[translate:2px_1px]">
        {mood === 'greeting' ? (
          <>
            {/* Smiling eyes: closed arcs. */}
            <path
              className="fill-none stroke-(--buddy-ink) stroke-[2.4] [stroke-linecap:round]"
              d="M57 56 Q60 52 63 56"
            />
            <path
              className="fill-none stroke-(--buddy-ink) stroke-[2.4] [stroke-linecap:round]"
              d="M77 56 Q80 52 83 56"
            />
          </>
        ) : (
          <>
            <ellipse
              className="fill-(--buddy-ink)"
              cx="60"
              cy="55"
              rx="2.6"
              ry="3"
            />
            <ellipse
              className="fill-(--buddy-ink)"
              cx="80"
              cy="55"
              rx="2.6"
              ry="3"
            />
          </>
        )}
      </g>
      <Glasses />
      {mood === 'hustle' && (
        <>
          <path
            className="fill-none stroke-(--buddy-ink) stroke-[2.4] [stroke-linecap:round]"
            d="M53 44 L63 47"
          />
          <path
            className="fill-none stroke-(--buddy-ink) stroke-[2.4] [stroke-linecap:round]"
            d="M87 44 L77 47"
          />
        </>
      )}

      <ellipse
        className="fill-(--mole-muzzle)"
        cx="70"
        cy="71"
        rx="13"
        ry="9"
      />
      <path
        className="fill-none stroke-(--buddy-ink) stroke-[1.2] opacity-45 [stroke-linecap:round]"
        d="M58 69 L46 66 M58 72 L46 73 M82 69 L94 66 M82 72 L94 73"
      />
      <ellipse className="fill-(--mole-nose)" cx="70" cy="67" rx="6.5" ry="5" />
      <circle className="fill-white opacity-60" cx="67.8" cy="65.4" r="1.6" />
      {mood === 'celebrate' || mood === 'greeting' ? (
        <path className="fill-(--buddy-ink)" d="M64 74 Q70 83 76 74 Z" />
      ) : mood === 'hustle' ? (
        <path
          className="fill-none stroke-(--buddy-ink) stroke-[2.2] [stroke-linecap:round]"
          d="M65 76 L75 76"
        />
      ) : (
        <path
          className="fill-none stroke-(--buddy-ink) stroke-[2.2] [stroke-linecap:round]"
          d="M65 74.5 Q70 79 75 74.5"
        />
      )}
      {mood === 'writing' && (
        <ellipse className="fill-[#e86f7a]" cx="72" cy="78" rx="2.4" ry="1.8" />
      )}
    </g>
  );
}

/** Round glasses: a mole's eyes are small, and these make the most of them. */
function Glasses() {
  return (
    <g className="fill-none stroke-(--buddy-ink) stroke-2">
      <circle className="fill-white/25" cx="60" cy="55" r="7.5" />
      <circle className="fill-white/25" cx="80" cy="55" r="7.5" />
      <path
        className="[stroke-linecap:round]"
        d="M67.5 54.5 Q70 52 72.5 54.5 M52.5 54 L45 51 M87.5 54 L95 51"
      />
    </g>
  );
}

function Headphones() {
  return (
    <g>
      <path
        className="fill-none stroke-(--buddy-ink) stroke-4 [stroke-linecap:round]"
        d="M42 54 Q42 14 70 14 Q98 14 98 54"
      />
      <rect
        className="fill-(--color-accent)"
        x="35"
        y="46"
        width="10"
        height="16"
        rx="4"
      />
      <rect
        className="fill-(--color-accent)"
        x="95"
        y="46"
        width="10"
        height="16"
        rx="4"
      />
    </g>
  );
}

function BowTie() {
  return (
    <g className="fill-[#e5484d]">
      <path d="M70 87 L58 81 L58 93 Z" />
      <path d="M70 87 L82 81 L82 93 Z" />
      <rect x="66.5" y="84" width="7" height="6" rx="2" />
    </g>
  );
}

function Necktie() {
  return (
    <g className="fill-(--color-accent)">
      <path d="M66 84 L74 84 L72.5 89 L67.5 89 Z" />
      <path d="M67.5 89 L72.5 89 L76 104 L70 110 L64 104 Z" />
    </g>
  );
}

/** Mining is what moles do: a hard hat with its lamp lit. */
function HardHat() {
  return (
    <g>
      <path
        className="fill-(--mole-hat)"
        d="M42 40 Q43 13 70 13 Q97 13 98 40 Z"
      />
      <path
        className="fill-none stroke-[#d99a26] stroke-5 [stroke-linecap:round]"
        d="M36 41 H104"
      />
      <circle
        className="fill-[#fff6c9] stroke-[#c98b20] stroke-[1.5]"
        cx="70"
        cy="27"
        r="5.5"
      />
    </g>
  );
}

function PartyHat() {
  return (
    <g>
      <path className="fill-(--color-accent)" d="M70 3 L58 27 L82 27 Z" />
      <path
        className="fill-none stroke-white stroke-2 opacity-80"
        d="M64.5 14 L75.5 17 M61.5 21 L78.5 24"
      />
      <circle className="fill-(--mole-hat)" cx="70" cy="3" r="3.5" />
    </g>
  );
}
