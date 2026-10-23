import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { IconCircleCheck, IconPlugConnected } from '@tabler/icons-react';
import {
  ExtensionTokenResponseSchema,
  type ExtensionConnectMessage,
} from '@resumegraph/core';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { jsonRequest } from '../../api/http.js';
import { m } from '../../i18n/index.js';

/** The extension ids this app hands a sign-in token to — and no others. */
export function allowedExtensionIds(
  raw = import.meta.env.VITE_EXTENSION_IDS ?? '',
): string[] {
  return String(raw)
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

type ChromeRuntime = {
  sendMessage(id: string, message: unknown): Promise<unknown>;
};

/** Chrome's site-to-extension channel, present when an extension lists this origin. */
function chromeSend(id: string, message: ExtensionConnectMessage) {
  const runtime = (globalThis as { chrome?: { runtime?: ChromeRuntime } })
    .chrome?.runtime;
  if (!runtime?.sendMessage) {
    return Promise.reject(new Error('extension not reachable'));
  }
  return runtime.sendMessage(id, message);
}

export interface ExtensionConnectProps {
  /** Injectable for tests; default to the API and Chrome. */
  mintToken?: () => Promise<string>;
  send?: (id: string, message: ExtensionConnectMessage) => Promise<unknown>;
  allowed?: string[];
}

const mint = async () =>
  ExtensionTokenResponseSchema.parse(
    await jsonRequest<unknown>('/auth/extension-token', {}),
  ).token;

type State = 'unknown' | 'connecting' | 'connected' | 'failed';

/**
 * The browser extension's sign-in (#141). Opened by the extension with its own
 * id; signed in here, the page mints a single-use token and hands it to that
 * extension. Only to an id on the allowlist: any extension can open this page,
 * and one that is not ours must not walk away with the account.
 */
export default function ExtensionConnect({
  mintToken = mint,
  send = chromeSend,
  allowed = allowedExtensionIds(),
}: ExtensionConnectProps) {
  const [params] = useSearchParams();
  const id = params.get('ext') ?? '';
  const known = allowed.includes(id);
  const [state, setState] = useState<State>(known ? 'connecting' : 'unknown');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!known) return;
    let alive = true;
    setState('connecting');
    mintToken()
      .then((token) => send(id, { type: 'resumegraph:connect', token }))
      /* Connected only when the extension says it took the token. */
      .then((reply) => {
        if ((reply as { ok?: unknown } | undefined)?.ok !== true) {
          throw new Error('extension refused the token');
        }
        if (alive) setState('connected');
      })
      .catch(() => alive && setState('failed'));
    return () => {
      alive = false;
    };
  }, [known, id, mintToken, send, attempt]);

  return (
    <div
      data-slot="page"
      className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 py-16 text-center"
    >
      {state === 'connected' ? (
        <IconCircleCheck
          size={44}
          className="text-(--color-success-ink)"
          aria-hidden="true"
        />
      ) : (
        <IconPlugConnected
          size={44}
          className="text-(--color-accent)"
          aria-hidden="true"
        />
      )}
      <h1 className="text-[1.5rem] leading-[1.2] font-semibold tracking-[-0.015em]">
        {state === 'connected' ? m.ext_connected_title() : m.ext_title()}
      </h1>
      {state === 'connecting' && (
        <p className="flex items-center gap-2 text-sm text-(--color-text-muted)">
          <Spinner className="size-4" />
          {m.ext_connecting()}
        </p>
      )}
      {state === 'connected' && (
        <p className="text-sm text-(--color-text-muted)">
          {m.ext_connected_text()}
        </p>
      )}
      {state === 'unknown' && (
        <Alert variant="destructive" role="alert" className="text-left">
          {m.ext_unknown()}
        </Alert>
      )}
      {state === 'failed' && (
        <>
          <Alert variant="destructive" role="alert" className="text-left">
            {m.ext_failed()}
          </Alert>
          <Button onClick={() => setAttempt((n) => n + 1)}>
            {m.common_try_again()}
          </Button>
        </>
      )}
    </div>
  );
}
