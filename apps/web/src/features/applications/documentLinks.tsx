import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { IconBriefcase } from '@tabler/icons-react';
import type { DocumentKind, DocumentLinkIndexEntry } from '@resumegraph/core';
import { Badge } from '@/components/ui/badge';
import { ApplicationRefusedError, type ApplicationClient } from '../../api.js';
import { track } from '../../analytics.js';
import { m } from '../../i18n/index.js';
import { stageLabel } from './labels.js';

interface DocumentLinks {
  /** Null outside the shell: no chips, no tracking actions. */
  client: ApplicationClient | null;
  links: readonly DocumentLinkIndexEntry[];
  refresh: () => void;
}

const Context = createContext<DocumentLinks>({
  client: null,
  links: [],
  refresh: () => undefined,
});

/**
 * Which application holds each library document, read once for the whole
 * shell and refreshed after anything that links or unlinks one (#125).
 */
export function DocumentLinksProvider({
  client,
  children,
}: {
  client: ApplicationClient;
  children: ReactNode;
}) {
  const [links, setLinks] = useState<DocumentLinkIndexEntry[]>([]);
  const [generation, setGeneration] = useState(0);
  const refresh = useCallback(() => setGeneration((g) => g + 1), []);

  useEffect(() => {
    let alive = true;
    client
      .documentLinks()
      .then((next) => alive && setLinks(next))
      /* Chips are a convenience: without the index the library still works. */
      .catch(() => alive && setLinks([]));
    return () => {
      alive = false;
    };
  }, [client, generation]);

  const value = useMemo(
    () => ({ client, links, refresh }),
    [client, links, refresh],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useDocumentLinks = () => useContext(Context);

export function useLinksFor(kind: DocumentKind, id: string) {
  const { links } = useDocumentLinks();
  return useMemo(
    () => links.filter((l) => l.kind === kind && l.id === id),
    [links, kind, id],
  );
}

/** "Acme · Interviewing", opening the application; "+1" when there are more. */
export function ApplicationChip({
  kind,
  id,
}: {
  kind: DocumentKind;
  id: string;
}) {
  const [first, ...rest] = useLinksFor(kind, id);
  if (!first) return null;
  return (
    <Badge
      variant="outline"
      className="relative z-10 mt-1 max-w-full justify-self-start gap-1 font-normal"
      render={
        <Link
          to={`/applications/${encodeURIComponent(first.application_id)}`}
          aria-label={m.track_chip_open({
            company: first.company,
            stage: stageLabel(first.stage),
          })}
        />
      }
    >
      <IconBriefcase aria-hidden="true" />
      <span className="truncate">
        {first.company} · {stageLabel(first.stage)}
      </span>
      {rest.length > 0 && (
        <span className="text-muted-foreground">+{rest.length}</span>
      )}
    </Badge>
  );
}

/**
 * Track a tailored resume as an application, then open it. A posting that named
 * no company goes to the import sheet, which asks for one. Null outside the
 * shell.
 */
export function useTrackRun() {
  const { client, refresh } = useDocumentLinks();
  const navigate = useNavigate();
  return useMemo(
    () =>
      client &&
      (async (runId: string) => {
        try {
          const view = await client.trackRun(runId);
          refresh();
          track('application-added');
          navigate(`/applications/${encodeURIComponent(view.id)}`);
        } catch (error) {
          if (
            error instanceof ApplicationRefusedError &&
            error.reason === 'no_company'
          ) {
            navigate(`/applications?import=${encodeURIComponent(runId)}`);
            return;
          }
          toast.error(m.track_action_failed());
        }
      }),
    [client, refresh, navigate],
  );
}
