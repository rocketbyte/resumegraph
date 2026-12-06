import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_SHARE_VISIBILITY,
  type ShareStatus,
  type ShareVisibility,
} from '@resumegraph/core';
import type { ShareClient } from '../../api';
import { ShareAction, SharesProvider } from './sharing';

const LINK = 'AAAAAAAAAAAAAAAAAAAAAA';

const status = (over: Partial<ShareStatus> = {}): ShareStatus => ({
  link_id: LINK,
  visibility: DEFAULT_SHARE_VISIBILITY,
  view_count: 3,
  outdated: false,
  ...over,
});

function client(initial: ShareStatus | null = null) {
  return {
    getShare: vi.fn(async () => initial),
    share: vi.fn(async (_run: string, visibility: ShareVisibility) =>
      status({ visibility }),
    ),
    stopSharing: vi.fn(async () => undefined),
    listShares: vi.fn(async () => []),
  } satisfies ShareClient;
}

function Harness() {
  const [open, setOpen] = useState(false);
  return <ShareAction runId="r1" open={open} onOpenChange={setOpen} />;
}

async function openCard(c: ShareClient) {
  render(
    <SharesProvider client={c}>
      <Harness />
    </SharesProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Share' }));
  await screen.findByRole('checkbox', { name: 'Email' });
}

const checked = (name: string) =>
  screen.getByRole('checkbox', { name }).getAttribute('aria-checked');

describe('sharing a resume (#142)', () => {
  it('shares with the recommended settings, gives the link, and stops sharing', async () => {
    const c = client();
    await openCard(c);
    expect(checked('Email')).toBe('false');
    expect(checked('Phone')).toBe('false');
    expect(checked('Location')).toBe('false');
    expect(checked('Links')).toBe('true');

    fireEvent.click(screen.getByRole('checkbox', { name: 'Email' }));
    // The card's own Share, after the button that opened it.
    fireEvent.click(screen.getAllByRole('button', { name: 'Share' }).at(-1)!);

    const link = await screen.findByRole('textbox', {
      name: 'Link to your resume',
    });
    expect(c.share).toHaveBeenCalledWith('r1', {
      ...DEFAULT_SHARE_VISIBILITY,
      email: true,
    });
    expect((link as HTMLInputElement).value).toContain(`/r/${LINK}`);
    expect(
      screen
        .getByRole('link', { name: 'View public page' })
        .getAttribute('href'),
    ).toContain(`/r/${LINK}`);
    expect(
      screen.queryByRole('button', { name: 'Publish changes' }),
    ).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Stop sharing' }));
    await waitFor(() => expect(c.stopSharing).toHaveBeenCalledWith('r1'));
    expect(await screen.findByRole('checkbox', { name: 'Email' })).toBeTruthy();
    expect(
      screen.queryByRole('textbox', { name: 'Link to your resume' }),
    ).toBeNull();
  });

  it('offers to publish again once the resume changed since it was shared', async () => {
    const c = client(status({ outdated: true }));
    await openCard(c);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Publish changes' }),
    );
    await waitFor(() =>
      expect(c.share).toHaveBeenCalledWith('r1', DEFAULT_SHARE_VISIBILITY),
    );
  });
});
