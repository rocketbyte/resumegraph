import type { Transition, Variants } from 'motion/react';

/*
 * The wizard's motion vocabulary (#139), in one place so every scene moves
 * alike: soft springs that settle without a bounce a reader would notice, and
 * nothing but transform, opacity and a little blur on a step changing hands. `MotionConfig reducedMotion="user"` on
 * the frame turns the movement off for readers who ask; fades remain.
 */

/**
 * The wizard arriving over the app: fast, with one small rebound as it lands —
 * a sheet set down, not a panel dragged in. It leaves quicker still and without
 * the rebound, since nobody waits to watch something go.
 */
export const FRAME: Transition = {
  type: 'spring',
  visualDuration: 0.42,
  bounce: 0.24,
};
export const FRAME_OUT: Transition = {
  type: 'tween',
  duration: 0.26,
  ease: [0.4, 0, 1, 1],
};

/** One step handing over to the next. */
export const STEP: Transition = {
  type: 'spring',
  stiffness: 340,
  damping: 36,
};

/** Small things arriving: lines, chips, parts of the résumé. */
export const SETTLE: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
};

/**
 * Steps enter from the side they are travelling towards, coming into focus
 * as they settle — a hand-over, not a slide: the new step is a little soft and
 * a touch small until it lands, and the old one leaves the same way.
 */
export const stepVariants: Variants = {
  enter: (direction: number) => ({
    x: direction * 48,
    opacity: 0,
    scale: 0.985,
    filter: 'blur(6px)',
  }),
  center: { x: 0, opacity: 1, scale: 1, filter: 'blur(0px)' },
  exit: (direction: number) => ({
    x: direction * -48,
    opacity: 0,
    scale: 0.985,
    filter: 'blur(6px)',
  }),
};

/** A soft, slow ease for things that loop: reading, writing, breathing. */
export const DRIFT = [0.45, 0, 0.55, 1] as const;

/** A list whose children arrive one after another. */
export const cascade = (stagger = 0.04, delay = 0): Variants => ({
  hidden: {},
  shown: { transition: { staggerChildren: stagger, delayChildren: delay } },
});

/** One child of a cascade: rises a little as it fades in. */
export const rise: Variants = {
  hidden: { opacity: 0, y: 10 },
  shown: { opacity: 1, y: 0, transition: SETTLE },
};
