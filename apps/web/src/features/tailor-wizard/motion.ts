import type { Transition, Variants } from 'motion/react';

/*
 * The wizard's motion vocabulary (#139), in one place so every scene moves
 * alike: short eased fades with a small movement, and nothing but transform
 * and opacity. `MotionConfig reducedMotion="user"` on
 * the frame turns the movement off for readers who ask; fades remain.
 */

/** One soft ease for everything that arrives: quick to start, long to settle. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/**
 * The wizard arriving over the app (#152): it fades up a short way and settles,
 * with no overshoot. Only opacity and a small transform move, so it stays
 * smooth however heavy the screen behind it is. It leaves quicker still.
 */
export const FRAME: Transition = {
  type: 'tween',
  duration: 0.34,
  ease: EASE_OUT,
};
export const FRAME_OUT: Transition = {
  type: 'tween',
  duration: 0.2,
  ease: [0.4, 0, 1, 1],
};

/** One step handing over to the next: the old one fades out, then the new one in. */
export const STEP: Transition = {
  type: 'tween',
  duration: 0.3,
  ease: EASE_OUT,
};

/** Small things arriving: lines, chips, parts of the resume. */
export const SETTLE: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 32,
};

/**
 * Steps fade in from a short way along the direction of travel, after the
 * previous step has faded out. No blur or scale: each would repaint the whole
 * page on every frame.
 */
export const stepVariants: Variants = {
  enter: (direction: number) => ({ x: direction * 16, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({
    x: direction * -12,
    opacity: 0,
    transition: { type: 'tween', duration: 0.16, ease: [0.4, 0, 1, 1] },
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
