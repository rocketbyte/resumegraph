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
import {
  DEFAULT_SHARE_VISIBILITY,
  type ShareStatus,
  type ShareSummary,
  type ShareVisibility,
} from '@resumegraph/core';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Alert } from '@/components/ui/alert';
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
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
 * refreshed after the share card changes one (#142).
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

/** Whether this screen can share at all: inside the shell, never for a guest. */
export const useCanShare = () => useShares().client !== null;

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

/**
 * The Share button beside Export, and the card it opens. Controlled, so the
 * library's "Share" item can open the preview with the card already open
 * (`?share`). Nothing outside the shell.
 */
export function ShareAction({
  runId,
  open,
  onOpenChange,
}: {
  runId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { client, refresh } = useShares();
  if (!client) return null;
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger render={<Button variant="outline" />}>
        <IconShare size={16} />
        {m.share_action()}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        {/* Mounted while open, so it reads the link fresh each time. */}
        {open && (
          <ShareCard runId={runId} client={client} onChanged={refresh} />
        )}
      </PopoverContent>
    </Popover>
  );
}

type Loaded =
  | { state: 'loading' }
  | { state: 'failed' }
  | { state: 'ready'; share: ShareStatus | null };

const FIELDS: { key: keyof ShareVisibility; label: () => string }[] = [
  { key: 'email', label: m.share_field_email },
  { key: 'phone', label: m.share_field_phone },
  { key: 'location', label: m.share_field_location },
  { key: 'links', label: m.share_field_links },
  { key: 'photo', label: m.share_field_photo },
];

const sameVisibility = (a: ShareVisibility, b: ShareVisibility) =>
  FIELDS.every(({ key }) => a[key] === b[key]);

/**
 * Choose what the viewer sees (the recommended defaults ticked), Share to get
 * the link, then copy it or view the public page. Publishing again is offered
 * only when it would change something: the resume moved on, or the settings
 * differ from the ones on the link.
 */
function ShareCard({
  runId,
  client,
  onChanged,
}: {
  runId: string;
  client: ShareClient;
  onChanged: () => void;
}) {
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' });
  const [visibility, setVisibility] = useState(DEFAULT_SHARE_VISIBILITY);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    client
      .getShare(runId)
      .then((share) => {
        if (!alive) return;
        setLoaded({ state: 'ready', share });
        if (share) setVisibility(share.visibility);
      })
      .catch(() => alive && setLoaded({ state: 'failed' }));
    return () => {
      alive = false;
    };
  }, [client, runId]);

  async function publish() {
    setBusy(true);
    try {
      const share = await client.share(runId, visibility);
      const first = loaded.state === 'ready' && loaded.share === null;
      setLoaded({ state: 'ready', share });
      onChanged();
      if (!first) toast.success(m.share_updated());
    } catch {
      toast.error(m.share_failed());
    } finally {
      setBusy(false);
    }
  }

  async function stop() {
    setBusy(true);
    try {
      await client.stopSharing(runId);
      setLoaded({ state: 'ready', share: null });
      setVisibility(DEFAULT_SHARE_VISIBILITY);
      onChanged();
      toast.success(m.share_stopped());
    } catch {
      toast.error(m.share_failed());
    } finally {
      setBusy(false);
    }
  }

  const share = loaded.state === 'ready' ? loaded.share : null;
  const url = share ? shareUrl(share.link_id) : '';
  const settingsChanged =
    share !== null && !sameVisibility(visibility, share.visibility);

  return (
    <>
      <PopoverHeader>
        <PopoverTitle>{m.share_heading()}</PopoverTitle>
        <PopoverDescription>{m.share_explain()}</PopoverDescription>
      </PopoverHeader>

      {loaded.state === 'failed' && (
        <Alert variant="destructive">{m.share_load_failed()}</Alert>
      )}

      {loaded.state === 'ready' && (
        <>
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-2 p-0 text-sm font-medium">
              {m.share_visible_heading()}
            </legend>
            {FIELDS.map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={visibility[key]}
                  disabled={busy}
                  onCheckedChange={(on) =>
                    setVisibility((v) => ({ ...v, [key]: on }))
                  }
                />
                {label()}
              </label>
            ))}
            {!share && (
              <p className="m-0 text-xs text-muted-foreground">
                {m.share_recommended()}
              </p>
            )}
          </fieldset>

          {!share && (
            <Button loading={busy} onClick={() => void publish()}>
              <IconShare size={16} />
              {m.share_create()}
            </Button>
          )}

          {share && (
            <>
              {(share.outdated || settingsChanged) && (
                <div className="flex flex-col gap-2">
                  <p className="m-0 text-xs text-muted-foreground">
                    {share.outdated
                      ? m.share_outdated()
                      : m.share_settings_changed()}
                  </p>
                  <Button loading={busy} onClick={() => void publish()}>
                    {m.share_publish()}
                  </Button>
                </div>
              )}

              <div className="flex gap-2">
                <Input
                  readOnly
                  value={url}
                  aria-label={m.share_link_label()}
                  onFocus={(e) => e.currentTarget.select()}
                />
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={m.share_copy()}
                  title={m.share_copy()}
                  onClick={() =>
                    void navigator.clipboard
                      .writeText(url)
                      .then(() => toast.success(m.share_copied()))
                  }
                >
                  <IconCopy size={16} />
                </Button>
              </div>

              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: 'outline' })}
                onClick={() => markOwnLink(share.link_id)}
              >
                <IconExternalLink size={16} />
                {m.share_view_public()}
              </a>

              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  {m.share_views({ count: share.view_count })}
                  {' · '}
                  {share.last_viewed_at
                    ? m.share_last_viewed({
                        when: relativeTime(share.last_viewed_at) ?? '',
                      })
                    : m.share_never_viewed()}
                </span>
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs text-destructive"
                  disabled={busy}
                  onClick={() => void stop()}
                >
                  {m.share_stop()}
                </Button>
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}
