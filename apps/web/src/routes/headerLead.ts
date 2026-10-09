import { createContext, useContext, type ReactNode } from 'react';

/*
 * What a host sets at the start of a document's header — the guest pages'
 * brand (#117). Everywhere else it is absent and the header is unchanged.
 */
const HeaderLeadContext = createContext<ReactNode>(null);

export const HeaderLeadProvider = HeaderLeadContext.Provider;

/** The host's header lead, or `null` where it sets none. */
export function useHeaderLead(): ReactNode {
  return useContext(HeaderLeadContext);
}
