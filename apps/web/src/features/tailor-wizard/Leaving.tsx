import type { ReactNode } from 'react';
import { useIsPresent } from 'motion/react';

/**
 * Content on its way out — a step or a question sliding away while the next
 * arrives — stays on screen for its exit, but is `inert` and hidden from
 * assistive technology the moment it starts to leave. Otherwise a keyboard or
 * screen-reader user could land in a card that is already gone, and two
 * answer boxes would carry the same name.
 */
export function Leaving({ children }: { children: ReactNode }) {
  const present = useIsPresent();
  return (
    <div inert={!present} aria-hidden={present ? undefined : true}>
      {children}
    </div>
  );
}
