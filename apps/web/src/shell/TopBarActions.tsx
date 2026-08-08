import { createContext, useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * The shell's top bar, opened to the screen inside it.
 *
 * A screen's primary actions belong in the bar the shell already draws, not in
 * a second band of its own: the editor used to stack a save/export strip above
 * the document, and one row of chrome is one row the résumé is pushed down by.
 *
 * A **portal into a slot the shell owns**, rather than an `actions` prop
 * threaded down through the router: the screens that have actions are two of a
 * dozen, and every route in between would have had to carry a prop it does not
 * use.
 */
const TopBarSlotContext = createContext<HTMLElement | null>(null);

export const TopBarSlotProvider = TopBarSlotContext.Provider;

export interface TopBarActionsProps {
  children: ReactNode;
}

/**
 * Renders its children into the shell's top bar.
 *
 * Outside a shell — a test, a standalone harness — it renders them **in place**
 * rather than dropping them. A component that silently discards its own actions
 * when mounted somewhere unexpected is a component whose tests can pass while
 * the buttons are gone.
 */
export function TopBarActions({ children }: TopBarActionsProps) {
  const slot = useContext(TopBarSlotContext);
  if (!slot) return <>{children}</>;
  return createPortal(children, slot);
}
