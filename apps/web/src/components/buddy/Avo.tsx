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

/** Avo: an avocado with a pit for a belly. Moods and props are `Buddy`'s. */
export function Avo({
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
        'group/buddy flex-none overflow-visible [--avo-band:#e5484d] [--buddy-card:#d6a46c] [--avo-cheek:#f2958f] [--avo-flesh:#d4e88a] [--buddy-ink:#2b2a26] [--avo-pit:#a86f3d] [--buddy-limb:#2f6230] [--avo-skin:#3f7d3a] [--buddy-wood-dark:#a2703f] [--buddy-wood:#c08a57] [&_*]:origin-center [&_*]:[transform-box:fill-box] motion-reduce:animate-none! motion-reduce:[&_*]:animate-none!',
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
        <ellipse
          className="fill-(--buddy-limb)"
          cx="58"
          cy="126"
          rx="8"
          ry="4"
        />
        <ellipse
          className="fill-(--buddy-limb)"
          cx="82"
          cy="126"
          rx="8"
          ry="4"
        />

        <path
          className="fill-none stroke-(--buddy-limb) stroke-6 [stroke-linecap:round] group-data-[mood=typing]/buddy:animate-buddy-tap-fast"
          d={leftArm}
        />
        {/* Writing reaches across the body, so that arm is drawn in front. */}
        {mood !== 'writing' && (
          <path
            className="fill-none stroke-(--buddy-limb) stroke-6 [stroke-linecap:round] group-data-[mood=wave]/buddy:origin-[0%_100%]! group-data-[mood=wave]/buddy:animate-buddy-wave group-data-[mood=greeting]/buddy:origin-[0%_100%]! group-data-[mood=greeting]/buddy:animate-buddy-wave group-data-[mood=typing]/buddy:animate-buddy-tap-fast-reverse group-data-[mood=working]/buddy:animate-buddy-tap group-data-[mood=office]/buddy:animate-buddy-tap-office"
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
              className="fill-none stroke-(--buddy-limb) stroke-6 [stroke-linecap:round] group-data-[mood=wave]/buddy:origin-[0%_100%]! group-data-[mood=wave]/buddy:animate-buddy-wave group-data-[mood=greeting]/buddy:origin-[0%_100%]! group-data-[mood=greeting]/buddy:animate-buddy-wave group-data-[mood=typing]/buddy:animate-buddy-tap-fast-reverse group-data-[mood=working]/buddy:animate-buddy-tap group-data-[mood=office]/buddy:animate-buddy-tap-office"
              d={rightArm}
            />
          </>
        )}
      </g>

      {mood === 'greeting' && (
        <g>
          {/* Motion lines beside the waving hand, and a twinkle above it. */}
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
      <g className="animate-buddy-blink group-data-[mood=greeting]/buddy:animate-none group-data-[mood=hustle]/buddy:animate-none group-data-[mood=thinking]/buddy:[translate:3px_-3px] group-data-[mood=typing]/buddy:[translate:0_3px] group-data-[mood=writing]/buddy:[translate:-3px_3px] group-data-[mood=working]/buddy:[translate:4px_0] group-data-[mood=office]/buddy:[translate:4px_1px]">
        {mood === 'greeting' ? (
          <>
            {/* Smiling eyes: closed arcs. */}
            <path
              className="fill-none stroke-(--buddy-ink) stroke-[2.6] [stroke-linecap:round]"
              d="M56 57 Q60 51 64 57"
            />
            <path
              className="fill-none stroke-(--buddy-ink) stroke-[2.6] [stroke-linecap:round]"
              d="M76 57 Q80 51 84 57"
            />
          </>
        ) : (
          <>
            <ellipse
              className="fill-(--buddy-ink)"
              cx="60"
              cy="56"
              rx="3.4"
              ry="4"
            />
            <ellipse
              className="fill-(--buddy-ink)"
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
            className="fill-none stroke-(--buddy-ink) stroke-[2.6] [stroke-linecap:round]"
            d="M54 47 L64 50"
          />
          <path
            className="fill-none stroke-(--buddy-ink) stroke-[2.6] [stroke-linecap:round]"
            d="M86 47 L76 50"
          />
        </>
      )}
      {mood === 'celebrate' || mood === 'greeting' ? (
        <path className="fill-(--buddy-ink)" d="M62 64 Q70 76 78 64 Z" />
      ) : mood === 'hustle' ? (
        <path
          className="fill-none stroke-(--buddy-ink) stroke-[2.6] [stroke-linecap:round]"
          d="M64 67 L76 67"
        />
      ) : (
        <path
          className="fill-none stroke-(--buddy-ink) stroke-[2.6] [stroke-linecap:round]"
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
