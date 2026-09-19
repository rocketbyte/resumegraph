import { createContext, useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * A floating dock the shell owns, opened to the screen inside it.
 *
 * A screen's primary actions belong somewhere the shell places consistently,
 * not in a band of the screen's own: the editor used to stack a save/export
 * strip above the document, and one row of chrome is one row the resume is
 * pushed down by. That reasoning is why these were portalled into the top bar,
 * and it is the same reasoning that survives the bar's removal — the dock
 * **floats over** the content instead of reserving a row of it, so the actions
 * are placed once, consistently, and cost the workspace no height at all.
 *
 * A **portal into a slot the shell owns**, rather than an `actions` prop
 * threaded down through the router: the screens that have actions are two of a
 * dozen, and every route in between would have had to carry a prop it does not
 * use.
 */
const ScreenActionSlotContext = createContext<HTMLElement | null>(null);

export const ScreenActionSlotProvider = ScreenActionSlotContext.Provider;

export interface ScreenActionsProps {
  children: ReactNode;
}

/**
 * Renders its children into the shell's floating action dock.
 *
 * Outside a shell — a test, a standalone harness — it renders them **in place**
 * rather than dropping them. A component that silently discards its own actions
 * when mounted somewhere unexpected is a component whose tests can pass while
 * the buttons are gone.
 */
export function ScreenActions({ children }: ScreenActionsProps) {
  const slot = useContext(ScreenActionSlotContext);
  if (!slot) return <>{children}</>;
  return createPortal(children, slot);
}
