import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ShareStatus } from '@resumegraph/core';
import type { ShareClient } from '../../api';
import { ShareAction, SharesProvider } from './sharing';

const shared: ShareStatus = {
  link_id: 'AAAAAAAAAAAAAAAAAAAAAA',
  show_contact: false,
  view_count: 3,
  outdated: false,
};

function client(initial: ShareStatus | null = null) {
  return {
    getShare: vi.fn(async () => initial),
    share: vi.fn(async (_run: string, show: boolean) => ({
      ...shared,
      show_contact: show,
    })),
    stopSharing: vi.fn(async () => undefined),
    listShares: vi.fn(async () => []),
  } satisfies ShareClient;
}

function open(c: ShareClient) {
  render(
    <SharesProvider client={c}>
      <ShareAction runId="r1" />
    </SharesProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Share' }));
}

describe('sharing a resume (#142)', () => {
  it('creates a link without contact details, then stops sharing it', async () => {
    const c = client();
    open(c);
    const toggle = await screen.findByRole('switch', { name: 'Share link' });
    await waitFor(() =>
      expect(toggle.hasAttribute('data-disabled')).toBe(false),
    );

    fireEvent.click(toggle);
    const link = await screen.findByRole('textbox', {
      name: 'Link to your resume',
    });
    expect(c.share).toHaveBeenCalledWith('r1', false);
    expect((link as HTMLInputElement).value).toContain(`/r/${shared.link_id}`);
    expect(screen.getByText(/3 views/)).toBeTruthy();

    fireEvent.click(screen.getByRole('switch', { name: 'Share link' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('textbox', { name: 'Link to your resume' }),
      ).toBeNull(),
    );
    expect(c.stopSharing).toHaveBeenCalledWith('r1');
  });

  it('offers to update a link whose resume changed since it was shared', async () => {
    const c = client({ ...shared, outdated: true });
    open(c);
    fireEvent.click(await screen.findByRole('button', { name: 'Update link' }));
    await waitFor(() => expect(c.share).toHaveBeenCalledWith('r1', false));
  });
});
