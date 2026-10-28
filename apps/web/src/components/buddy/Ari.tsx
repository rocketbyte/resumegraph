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
} from './props';

/**
 * Ari, a career coach: a person rather than an animal, because the app's
 * buddy does a person's job — asks about your experience, reads the posting,
 * drafts with you — and a job search is serious enough that a peer reads as
 * more trustworthy than a pet. Funny but professional: a sturdy man in the
 * product's azure blazer and a violet tie, with a quiff that will not lie
 * flat, thick brows and round glasses. The comedy is in the acting — a
 * magnified eye, a tie flung over his shoulder, a tongue out while he writes —
 * never in the clothes.
 *
 * Each mood acts out what the app is doing where it is shown:
 * - `greeting`: the interview coach says hello, clipboard under his arm.
 * - `thinking`: reads the posting through a magnifying glass.
 * - `working`: goes over your resume, page in hand.
 * - `writing`: takes notes on your answer.
 * - `hustle`: hauls the documents while the resume is written.
 * - `celebrate`: the resume is ready.
 *
 * Skin, hair and clothes are `--ari-*` custom properties. Moods and the
 * shared props are `Buddy`'s.
 */
export function Ari({
  mood = 'idle',
  size = 96,
  label,
  className,
}: BuddyProps) {
  const [leftArm, rightArm] = ARI_ARMS[mood];
  const rightArmNode = (
    <Arm
      d={rightArm}
      className="group-data-[mood=wave]/buddy:origin-[0%_100%]! group-data-[mood=wave]/buddy:animate-buddy-wave group-data-[mood=greeting]/buddy:origin-[0%_100%]! group-data-[mood=greeting]/buddy:animate-buddy-wave group-data-[mood=typing]/buddy:animate-buddy-tap-fast-reverse group-data-[mood=working]/buddy:animate-buddy-tap group-data-[mood=office]/buddy:animate-buddy-tap-office"
    />
  );
  // Writing reaches across the body and the glass goes up to his eye, so
  // that arm is drawn in front.
  const armInFront = mood === 'writing' || mood === 'thinking';
  return (
    <svg
      viewBox="0 0 140 140"
      width={size}
      height={size}
      data-mood={mood}
      className={cn(
        'group/buddy flex-none overflow-visible [--ari-blazer-dark:#2456b8] [--ari-blazer:#2f6fe4] [--ari-cheek:#e9877a] [--ari-hair:#2b1d18] [--ari-pants:#2c3550] [--ari-shirt:#f6f3ee] [--ari-shoe:#5a3a28] [--ari-skin-shade:#a86d4b] [--ari-skin:#c68a63] [--ari-tie:var(--color-spark)] [--buddy-card:#d6a46c] [--buddy-ink:#2b2a26] [--buddy-limb:var(--ari-blazer)] [--buddy-wood-dark:#a2703f] [--buddy-wood:#c08a57] [&_*]:origin-center [&_*]:[transform-box:fill-box] motion-reduce:animate-none! motion-reduce:[&_*]:animate-none!',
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
        {/* Legs and shoes: brown brogues, the one flourish. */}
        <rect
          className="fill-(--ari-pants)"
          x="56"
          y="112"
          width="11"
          height="14"
          rx="3"
        />
        <rect
          className="fill-(--ari-pants)"
          x="73"
          y="112"
          width="11"
          height="14"
          rx="3"
        />
        <ellipse className="fill-(--ari-shoe)" cx="60" cy="126" rx="9" ry="4" />
        <ellipse className="fill-(--ari-shoe)" cx="80" cy="126" rx="9" ry="4" />

        <Arm
          d={leftArm}
          className="group-data-[mood=typing]/buddy:animate-buddy-tap-fast"
        />
        {!armInFront && rightArmNode}

        <Torso mood={mood} />
        <Head mood={mood} />

        {mood === 'celebrate' && <PartyHat />}
        {mood === 'greeting' && <Clipboard />}

        {/* What Ari holds moves with Ari. */}
        {mood === 'hustle' && <DocumentBox />}
        {mood === 'writing' && <Notepad />}
        {mood === 'thinking' && <MagnifyingGlass />}
        {armInFront && rightArmNode}
      </g>

      {(mood === 'greeting' || mood === 'wave') && (
        <g>
          {/* Motion lines beside the waving hand, and a twinkle above it. */}
          <path
            className="fill-none stroke-(--ari-blazer) stroke-[2.5] [stroke-linecap:round] animate-buddy-hello"
            d="M122 46 q5 5 2 12"
          />
          <path
            className="fill-none stroke-(--ari-blazer) stroke-[2.5] [stroke-linecap:round] animate-buddy-hello [animation-delay:0.15s]"
            d="M128 40 q7 8 3 18"
          />
          {mood === 'greeting' && (
            <path
              className="fill-[#f4b740] animate-buddy-twinkle"
              d="M104 14 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 z"
            />
          )}
        </g>
      )}
      {mood === 'hustle' && (
        <path
          className="fill-[#7cc3f2] group-data-[mood=hustle]/buddy:animate-buddy-sweat"
          d="M104 36c0 0-5 6-5 9a5 5 0 0 0 10 0c0-3-5-9-5-9z"
        />
      )}
      {mood === 'typing' && <Laptop />}
      {mood === 'working' && <Page />}
      {mood === 'office' && <Desk />}
      {mood === 'celebrate' && <Sparks />}
    </svg>
  );
}

/* His shoulders are the shared poses' (x 40 / 100); only the glass is his. */
const ARI_ARMS: Record<BuddyMood, readonly [string, string]> = {
  ...ARMS,
  thinking: [ARMS.thinking[0], 'M100 82 Q112 74 99 66'],
};

/** A blazer sleeve with a shirt cuff and a hand, posed as one piece. */
function Arm({ d, className }: { d: string; className?: string }) {
  const [x, y] = d.trim().split(/\s+/).slice(-2).map(Number);
  return (
    <g className={className}>
      <path
        className="fill-none stroke-(--ari-blazer) stroke-9 [stroke-linecap:round]"
        d={d}
      />
      <circle className="fill-(--ari-shirt)" cx={x} cy={y} r="4.5" />
      <circle className="fill-(--ari-skin)" cx={x} cy={y} r="4" />
    </g>
  );
}

/*
 * The tie hangs from its knot; the mood swings it — flung over his shoulder
 * while he hauls, flying out as he jumps.
 */
const TIE_SWING: Partial<Record<BuddyMood, string>> = {
  hustle: 'rotate-[-125deg]',
  celebrate: 'rotate-[-40deg]',
};

/** The azure blazer over a white shirt and the violet tie. */
function Torso({ mood }: { mood: BuddyMood }) {
  return (
    <g>
      <rect
        className="fill-(--ari-skin-shade)"
        x="64.5"
        y="68"
        width="11"
        height="10"
        rx="3"
      />
      <path
        className="fill-(--ari-blazer)"
        d="M39 93C39 80 53 74.5 70 74.5C87 74.5 101 80 101 93V115Q101 118 98 118H42Q39 118 39 115Z"
      />
      <path className="fill-(--ari-shirt)" d="M60 76 L70 100 L80 76 Z" />
      <path
        className="fill-(--ari-blazer-dark)"
        d="M60 76 L70 100 L64 102 L56 80 Z M80 76 L70 100 L76 102 L84 80 Z"
      />
      <circle className="fill-(--ari-blazer-dark)" cx="70" cy="106" r="1.6" />
      <circle className="fill-(--ari-blazer-dark)" cx="70" cy="112" r="1.6" />
      {/* A pocket square in the spark colour. */}
      <path className="fill-(--ari-tie)" d="M85 92 l3 -4 l2 3 l2 -3 l2 4 Z" />
      {mood === 'office' && (
        // At the desk, a lanyard and a badge.
        <g>
          <path
            className="fill-none stroke-(--ari-tie) stroke-[1.5]"
            d="M62 77 L57 98 M78 77 L83 98"
          />
          <rect
            className="fill-white stroke-(--ari-tie) stroke-[1.2]"
            x="52"
            y="97"
            width="10"
            height="12"
            rx="1.5"
          />
        </g>
      )}
      <g className={cn('origin-[50%_0%]!', TIE_SWING[mood])}>
        <path className="fill-(--ari-tie)" d="M67 76 H73 L72 80.5 H68 Z" />
        <path
          className="fill-(--ari-tie)"
          d="M68 80.5 H72 L74.5 95 L70 100 L65.5 95 Z"
        />
        <path
          className="fill-none stroke-white/45 stroke-[1.2]"
          d="M68.2 85 L71.8 83.4 M67.3 90 L72.7 87.6 M66.8 95 L73.2 92.2"
        />
      </g>
    </g>
  );
}

function Head({ mood }: { mood: BuddyMood }) {
  return (
    <g>
      <circle className="fill-(--ari-skin)" cx="44" cy="52" r="5" />
      <circle className="fill-(--ari-skin)" cx="96" cy="52" r="5" />
      <ellipse className="fill-(--ari-skin)" cx="70" cy="49" rx="26" ry="26" />
      <Hair mood={mood} />
      <Face mood={mood} />
    </g>
  );
}

/** Short at the sides, a quiff on top with a cowlick that will not lie down. */
function Hair({ mood }: { mood: BuddyMood }) {
  return (
    <g className="fill-(--ari-hair)">
      <path d="M44 52C41 33 52 21 70 21C88 21 99 33 96 52C94 44 92 40 89 37C80 39 62 39 51 37C48 40 46 45 44 52Z" />
      <path d="M48 36C47 21 59 13 73 14C86 15 94 23 92 32C86 26 77 24 69 27C61 29 54 32 48 36Z" />
      <path
        className={cn(
          'origin-[0%_100%]! fill-none stroke-(--ari-hair) stroke-[2.6] [stroke-linecap:round]',
          mood === 'celebrate' && 'animate-buddy-hello',
        )}
        d="M70 14.5 q2 -7 8 -5"
      />
    </g>
  );
}

const BROWS: Record<BuddyMood, string> = {
  idle: 'M53 40 Q60 36 66 39 M74 39 Q80 36 87 40',
  wave: 'M53 38 Q60 34 66 37 M74 37 Q80 34 87 38',
  greeting: 'M53 37 Q60 33 66 36 M74 36 Q80 33 87 37',
  // Squinting at the posting: one brow down, one up over the glass.
  thinking: 'M53 41 Q60 39 66 41.5 M74 35 Q80 31 87 35',
  typing: 'M53 41 Q60 39 66 41 M74 41 Q80 39 87 41',
  writing: 'M53 40 Q60 38 66 40.5 M74 40.5 Q80 38 87 40',
  working: 'M53 39 Q60 36 66 39 M74 39 Q80 36 87 39',
  // Down toward the nose: determined.
  hustle: 'M53 37 L66 42 M87 37 L74 42',
  office: 'M53 40 Q60 36 66 39 M74 39 Q80 36 87 40',
  celebrate: 'M53 35 Q60 30 66 34 M74 34 Q80 30 87 35',
};

function Face({ mood }: { mood: BuddyMood }) {
  const happy = mood === 'celebrate' || mood === 'greeting';
  return (
    <g>
      <ellipse
        className="fill-(--ari-cheek) opacity-40"
        cx="51"
        cy="62"
        rx="4.5"
        ry="2.6"
      />
      <ellipse
        className="fill-(--ari-cheek) opacity-40"
        cx="89"
        cy="62"
        rx="4.5"
        ry="2.6"
      />
      <path
        className="fill-none stroke-(--ari-hair) stroke-[3.4] [stroke-linecap:round]"
        d={BROWS[mood]}
      />
      <g className="animate-buddy-blink group-data-[mood=greeting]/buddy:animate-none group-data-[mood=celebrate]/buddy:animate-none group-data-[mood=hustle]/buddy:animate-none group-data-[mood=thinking]/buddy:animate-none group-data-[mood=typing]/buddy:[translate:0_1.5px] group-data-[mood=writing]/buddy:[translate:-1.5px_1.5px] group-data-[mood=working]/buddy:[translate:2px_0] group-data-[mood=office]/buddy:[translate:2px_1px]">
        {happy ? (
          <path
            className="fill-none stroke-(--buddy-ink) stroke-[2.4] [stroke-linecap:round]"
            d="M56.5 52 Q60 48 63.5 52 M76.5 52 Q80 48 83.5 52"
          />
        ) : mood === 'hustle' ? (
          // Screwed up with effort.
          <path
            className="fill-none stroke-(--buddy-ink) stroke-[2.4] [stroke-linecap:round] [stroke-linejoin:round]"
            d="M56.5 49 L62 51.5 L56.5 54 M83.5 49 L78 51.5 L83.5 54"
          />
        ) : (
          <>
            <ellipse
              className="fill-(--buddy-ink)"
              cx="60"
              cy="51.5"
              rx="2.6"
              ry="3.1"
            />
            <ellipse
              className="fill-(--buddy-ink)"
              cx="80"
              cy="51.5"
              rx="2.6"
              ry="3.1"
            />
          </>
        )}
      </g>
      <Glasses />
      {/* A friendly, slightly generous nose. */}
      <ellipse
        className="fill-(--ari-skin-shade)"
        cx="70"
        cy="59"
        rx="4"
        ry="3.2"
      />
      <Mouth mood={mood} />
    </g>
  );
}

/** Round frames with a glint: the professional half of the joke. */
function Glasses() {
  return (
    <g className="fill-none stroke-(--buddy-ink) stroke-[2]">
      <circle className="fill-white/20" cx="60" cy="51.5" r="7.5" />
      <circle className="fill-white/20" cx="80" cy="51.5" r="7.5" />
      <path
        className="[stroke-linecap:round]"
        d="M67.5 51 Q70 49 72.5 51 M52.5 50.5 L45 48.5 M87.5 50.5 L95 48.5"
      />
      <path
        className="stroke-white stroke-[1.5] opacity-80 [stroke-linecap:round]"
        d="M55.5 48 L58 45.5 M75.5 48 L78 45.5"
      />
    </g>
  );
}

function Mouth({ mood }: { mood: BuddyMood }) {
  switch (mood) {
    case 'celebrate':
    case 'greeting':
    case 'wave':
      return (
        <g>
          <path className="fill-(--buddy-ink)" d="M61 65 Q70 77 79 65 Z" />
          <path
            className="fill-white"
            d="M62.6 65.4 H77.4 L76.6 67.4 H63.4 Z"
          />
          <path className="fill-[#e86f7a]" d="M65.5 71 Q70 75.5 74.5 71 Z" />
        </g>
      );
    case 'hustle':
      // Gritted teeth.
      return (
        <g>
          <path
            className="fill-white stroke-(--buddy-ink) stroke-[1.8] [stroke-linejoin:round]"
            d="M62 65.5 H78 V71 H62 Z"
          />
          <path
            className="fill-none stroke-(--buddy-ink) stroke-[1.2]"
            d="M62 68.2 H78 M66 65.5 V71 M70 65.5 V71 M74 65.5 V71"
          />
        </g>
      );
    case 'thinking':
      // Pursed to one side: hmm.
      return (
        <path
          className="fill-none stroke-(--buddy-ink) stroke-[2.2] [stroke-linecap:round]"
          d="M65 68.5 Q69 66.5 74 68 Q75.5 68.6 76 67"
        />
      );
    case 'writing':
    case 'typing':
      // Concentrating: tongue in the corner.
      return (
        <g>
          <path
            className="fill-none stroke-(--buddy-ink) stroke-[2.2] [stroke-linecap:round]"
            d="M64 66.5 Q70 70 76 66.5"
          />
          <ellipse
            className="fill-[#e86f7a]"
            cx="74"
            cy="69.5"
            rx="2.6"
            ry="2"
          />
        </g>
      );
    default:
      return (
        <path
          className="fill-none stroke-(--buddy-ink) stroke-[2.2] [stroke-linecap:round]"
          d="M63 66 Q70 72.5 77 66"
        />
      );
  }
}

/** Held up to his right eye, which it magnifies to comic size. */
function MagnifyingGlass() {
  return (
    <g>
      <path
        className="fill-none stroke-(--buddy-wood-dark) stroke-[4] [stroke-linecap:round]"
        d="M88 60 L97 67"
      />
      <circle
        className="fill-[color-mix(in_oklab,#bfe3ff_55%,transparent)] stroke-(--buddy-ink) stroke-[2.6]"
        cx="81"
        cy="51"
        r="11"
      />
      <ellipse className="fill-white" cx="81" cy="51.5" rx="6.5" ry="7.2" />
      <ellipse
        className="fill-(--buddy-ink)"
        cx="81.5"
        cy="52.5"
        rx="4"
        ry="4.6"
      />
      <circle className="fill-white" cx="83" cy="50.5" r="1.4" />
      <path
        className="fill-none stroke-white stroke-[1.6] opacity-80 [stroke-linecap:round]"
        d="M74 45 Q76 42 79.5 41.5"
      />
    </g>
  );
}

/** The coach's clipboard, tucked under his left arm. */
function Clipboard() {
  return (
    <g>
      <rect
        className="fill-(--buddy-wood)"
        x="27"
        y="86"
        width="20"
        height="25"
        rx="2"
      />
      <rect
        className="fill-white"
        x="29.5"
        y="90"
        width="15"
        height="19"
        rx="1"
      />
      <rect
        className="fill-(--buddy-ink)"
        x="33"
        y="84.5"
        width="8"
        height="4"
        rx="1.2"
      />
      <path
        className="fill-none stroke-(--color-accent) stroke-[1.6] [stroke-linecap:round]"
        d="M32 95 H42 M32 99.5 H40 M32 104 H41"
      />
    </g>
  );
}

function PartyHat() {
  return (
    <g>
      <path className="fill-(--ari-tie)" d="M62 -2 L50 22 L74 22 Z" />
      <path
        className="fill-none stroke-white stroke-2 opacity-80"
        d="M56.5 9 L67.5 12 M53.5 16 L70.5 19"
      />
      <circle className="fill-[#f4b740]" cx="62" cy="-2" r="3.5" />
    </g>
  );
}
