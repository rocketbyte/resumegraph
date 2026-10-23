import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ExtensionConnect from './ExtensionConnect';

const OURS = 'abcdefghijklmnopabcdefghijklmnop';

function renderAt(ext: string) {
  const mintToken = vi.fn(async () => 'custom-token');
  const send = vi.fn(async () => ({ ok: true }));
  render(
    <MemoryRouter initialEntries={[`/extension/connect?ext=${ext}`]}>
      <ExtensionConnect mintToken={mintToken} send={send} allowed={[OURS]} />
    </MemoryRouter>,
  );
  return { mintToken, send };
}

describe('connecting the browser extension', () => {
  it('hands the token to our extension, and says it is connected', async () => {
    const { send } = renderAt(OURS);
    expect(await screen.findByText(/the extension is connected/i)).toBeTruthy();
    expect(send).toHaveBeenCalledWith(OURS, {
      type: 'resumegraph:connect',
      token: 'custom-token',
    });
  });

  it('never mints a token for an extension it does not recognise', async () => {
    const { mintToken, send } = renderAt('someone-elses-extension-id');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(mintToken).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});
