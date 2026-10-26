import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { toast } from 'sonner';
import { IconCopy, IconExternalLink, IconShare } from '@tabler/icons-react';
import type { ShareStatus, ShareSummary } from '@resumegraph/core';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Alert } from '@/components/ui/alert';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { markOwnLink, shareUrl, type ShareClient } from '../../api/sharing.js';
import { relativeTime } from '../../relativeTime.js';
import { m } from '../../i18n/index.js';

interface Shares {
  /** Null outside the shell: a guest has no links to make. */
  client: ShareClient | null;
  shares: readonly ShareSummary[];
  refresh: () => void;
}

const Context = createContext<Shares>({
  client: null,
  shares: [],
  refresh: () => undefined,
});

/**
 * Which documents are shared, and their counts, read once for the shell and
 * refreshed after the share dialog changes one (#142).
 */
export function SharesProvider({
  client,
  children,
}: {
  client: ShareClient;
  children: ReactNode;
}) {
  const [shares, setShares] = useState<ShareSummary[]>([]);
  const [generation, setGeneration] = useState(0);
  const refresh = useCallback(() => setGeneration((g) => g + 1), []);

  useEffect(() => {
    let alive = true;
    client
      .listShares()
      .then((next) => alive && setShares(next))
      /* The chip is a convenience: without it the library still works. */
      .catch(() => alive && setShares([]));
    return () => {
      alive = false;
    };
  }, [client, generation]);

  const value = useMemo(
    () => ({ client, shares, refresh }),
    [client, shares, refresh],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

const useShares = () => useContext(Context);

/** "Shared · 12 views" on a document card; nothing when it is not shared. */
export function SharedChip({ runId }: { runId: string }) {
  const share = useShares().shares.find((s) => s.run_id === runId);
  if (!share) return null;
  return (
    <Badge
      variant="outline"
      className="mt-1 max-w-full justify-self-start gap-1 font-normal"
    >
      <IconShare aria-hidden="true" />
      <span className="truncate">
        {m.share_card_chip({ count: share.view_count })}
      </span>
    </Badge>
  );
}

/** The Share button beside Export, and its dialog. Nothing outside the shell. */
export function ShareAction({ runId }: { runId: string }) {
  const { client, refresh } = useShares();
  const [open, setOpen] = useState(false);
  if (!client) return null;
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <IconShare size={16} />
        {m.share_action()}
      </Button>
      {open && (
        <ShareDialog
          runId={runId}
          client={client}
          onChanged={refresh}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

type Loaded =
  | { state: 'loading' }
  | { state: 'failed' }
  | { state: 'ready'; share: ShareStatus | null };

function ShareDialog({
  runId,
  client,
  onChanged,
  onClose,
}: {
  runId: string;
  client: ShareClient;
  onChanged: () => void;
  onClose: () => void;
}) {
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    client
      .getShare(runId)
      .then((share) => alive && setLoaded({ state: 'ready', share }))
      .catch(() => alive && setLoaded({ state: 'failed' }));
    return () => {
      alive = false;
    };
  }, [client, runId]);

  /* Every change answers with the share as it now stands, or null when off. */
  async function change(
    work: () => Promise<ShareStatus | null>,
    done?: string,
  ) {
    setBusy(true);
    try {
      const share = await work();
      setLoaded({ state: 'ready', share });
      onChanged();
      if (done) toast.success(done);
    } catch {
      toast.error(m.share_failed());
    } finally {
      setBusy(false);
    }
  }

  const share = loaded.state === 'ready' ? loaded.share : null;
  const url = share ? shareUrl(share.link_id) : '';

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{m.share_title()}</DialogTitle>
          <DialogDescription>{m.share_explain()}</DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4">
          {loaded.state === 'failed' && (
            <Alert variant="destructive">{m.share_load_failed()}</Alert>
          )}
          {loaded.state !== 'failed' && (
            <label className="flex items-center gap-2 text-sm font-medium">
              <Switch
                checked={share !== null}
                disabled={busy || loaded.state === 'loading'}
                onCheckedChange={(on) =>
                  void change(async () => {
                    if (on) return client.share(runId, false);
                    await client.stopSharing(runId);
                    return null;
                  })
                }
              />
              {m.share_toggle()}
            </label>
          )}

          {share && (
            <>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={url}
                  aria-label={m.share_link_label()}
                  onFocus={(e) => e.currentTarget.select()}
                />
                <Button
                  variant="outline"
                  onClick={() =>
                    void navigator.clipboard
                      .writeText(url)
                      .then(() => toast.success(m.share_copied()))
                  }
                >
                  <IconCopy size={16} />
                  {m.share_copy()}
                </Button>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: 'outline' })}
                  onClick={() => markOwnLink(share.link_id)}
                >
                  <IconExternalLink size={16} />
                  {m.share_open()}
                </a>
              </div>

              <p className="m-0 text-sm text-muted-foreground">
                {m.share_views({ count: share.view_count })}
                {' · '}
                {share.last_viewed_at
                  ? m.share_last_viewed({
                      when: relativeTime(share.last_viewed_at) ?? '',
                    })
                  : m.share_never_viewed()}
              </p>

              <label className="flex items-start gap-2 text-sm">
                <Switch
                  className="mt-0.5"
                  checked={share.show_contact}
                  disabled={busy}
                  onCheckedChange={(show) =>
                    void change(() => client.share(runId, show))
                  }
                />
                <span className="flex flex-col gap-0.5">
                  <span className="font-medium">{m.share_show_contact()}</span>
                  <span className="text-muted-foreground">
                    {m.share_show_contact_hint()}
                  </span>
                </span>
              </label>

              {share.outdated && (
                <Alert className="flex flex-wrap items-center justify-between gap-2">
                  <span>{m.share_outdated()}</span>
                  <Button
                    size="sm"
                    loading={busy}
                    onClick={() =>
                      void change(
                        () => client.share(runId, share.show_contact),
                        m.share_updated(),
                      )
                    }
                  >
                    {m.share_update()}
                  </Button>
                </Alert>
              )}
            </>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
