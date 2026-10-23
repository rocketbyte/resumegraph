import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ApplicationView } from '@resumegraph/core';
import type { TrackerClient } from '../api';
import { Popup, type PopupProps } from './Popup';

function renderPopup(over: Partial<PopupProps> = {}) {
  const client: TrackerClient = {
    applications: vi.fn(async () => []),
    create: vi.fn(async () => ({ id: 'app-9' }) as ApplicationView),
  };
  const openTab = vi.fn();
  render(
    <Popup
      signedIn={async () => ({ email: 'ana@example.com' })}
      signOut={async () => undefined}
      client={client}
      readTab={async () => ({
        url: 'https://www.linkedin.com/jobs/view/123/?trk=x',
        pageTitle: 'LinkedIn',
        title: 'Senior Accountant',
        company: 'Brightline Health',
        location: 'Austin, TX',
        remote: true,
        description: 'Own the monthly close.',
      })}
      openTab={openTab}
      appUrl="https://app.example.com"
      extensionId="ext-1"
      {...over}
    />,
  );
  return { client, openTab };
}

describe('the extension popup', () => {
  it('saves the job on this page to the tracker, then opens it', async () => {
    const { client, openTab } = renderPopup();
    const role = (await screen.findByLabelText('Role')) as HTMLInputElement;
    expect(role.value).toBe('Senior Accountant');

    fireEvent.click(screen.getByRole('button', { name: 'Save to my tracker' }));
    await screen.findByText('Saved to your tracker');
    expect(client.create).toHaveBeenCalledWith({
      title: 'Senior Accountant',
      company: 'Brightline Health',
      location: 'Austin, TX',
      work_mode: 'remote',
      posting_url: 'https://www.linkedin.com/jobs/view/123',
      posting_text: 'Own the monthly close.',
      source: 'job_board',
      stage: 'applied',
      tags: [],
    });

    fireEvent.click(
      screen.getByRole('button', { name: 'Open in Resume Graph' }),
    );
    expect(openTab).toHaveBeenCalledWith(
      'https://app.example.com/applications/app-9',
    );
  });

  it('asks a signed-out candidate to connect, and reads nothing', async () => {
    const readTab = vi.fn(async () => null);
    const { openTab } = renderPopup({ signedIn: async () => null, readTab });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Connect my account' }),
    );
    expect(openTab).toHaveBeenCalledWith(
      'https://app.example.com/extension/connect?ext=ext-1',
    );
    expect(readTab).not.toHaveBeenCalled();
  });
});
