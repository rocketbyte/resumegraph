import type { Transition, Variants } from 'motion/react';

/*
 * The wizard's motion vocabulary (#139), in one place so every scene moves
 * alike: soft springs that settle without a bounce a reader would notice, and
 * nothing but transform and opacity. `MotionConfig reducedMotion="user"` on
 * the frame turns the movement off for readers who ask; fades remain.
 */

/** The whole wizard sliding over the app, and back out. */
export const FRAME: Transition = {
  type: 'spring',
  stiffness: 260,
  damping: 34,
  mass: 0.9,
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

/** Steps enter from the side they are travelling towards. */
export const stepVariants: Variants = {
  enter: (direction: number) => ({ x: direction * 56, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({ x: direction * -56, opacity: 0 }),
};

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
