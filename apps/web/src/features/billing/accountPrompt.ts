import { createContext, useContext } from 'react';

/*
 * Asking the visitor for an account, where they have none.
 *
 * Provided only by the guest pages (#117); everywhere else it is absent and
 * nothing changes. A screen that reaches something an account unlocks — the
 * usage notice, the download menu — offers to open it, and never needs to know
 * what a guest is.
 */
const AccountPromptContext = createContext<(() => void) | null>(null);

export const AccountPromptProvider = AccountPromptContext.Provider;

/** Opens the account prompt, or `null` where there is none to open. */
export function useAccountPrompt(): (() => void) | null {
  return useContext(AccountPromptContext);
}
