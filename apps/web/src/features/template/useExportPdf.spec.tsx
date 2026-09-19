import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { RunView } from '@cvgs/core';
import { ExportError, type ResumeClient } from '../../api.js';
import { useExportPdf } from './useExportPdf.js';

/**
 * What a candidate gets when the renderer cannot produce their file.
 *
 * This is the whole reliability argument for putting the export behind a
 * network service at all: the export may fail, and when it does the candidate
 * still leaves with a document, because the browser's own print is still there.
 * A test that only covered the happy path would let that quietly regress into a
 * dead end.
 */

/*
 * Deliberately missing `resume_object.name`: the file NAME must never be able to
 * fail the download. `resumeFileName` reads through to it, so an incomplete
 * resume used to throw inside the success path and be caught as "the export
 * failed" — discarding a PDF the server had already rendered, over its label.
 */
const run = {
  run_id: 'r1',
  result: { resume_object: {} },
} as unknown as RunView;

function Harness({ client }: { client: ResumeClient }) {
  const { status, exportPdf } = useExportPdf(client);
  return (
    <>
      <button onClick={() => void exportPdf(run)}>Export</button>
      <span data-testid="state">{status.state}</span>
      <span data-testid="message">
        {'message' in status ? status.message : ''}
      </span>
    </>
  );
}

const clientWith = (exportPdf: ResumeClient['exportPdf']): ResumeClient =>
  ({ exportPdf }) as unknown as ResumeClient;

describe('useExportPdf', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(window, 'print').mockImplementation(() => undefined);
    // jsdom implements neither, and the hook hands the blob to the browser.
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
      () => undefined,
    );
  });

  it('downloads the rendered file', async () => {
    const blob = new Blob(['%PDF-'], { type: 'application/pdf' });
    render(<Harness client={clientWith(async () => blob)} />);

    fireEvent.click(screen.getByText('Export'));

    await waitFor(() =>
      expect(screen.getByTestId('state').textContent).toContain('idle'),
    );
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob);
    expect(window.print).not.toHaveBeenCalled();
  });

  it('still downloads when the resume carries no name to build one from', async () => {
    /*
     * The anchor is captured from the click itself rather than by mocking
     * `document.createElement`, which React also uses to render.
     */
    let downloaded = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloaded = this.download;
    });
    render(<Harness client={clientWith(async () => new Blob(['%PDF-']))} />);

    fireEvent.click(screen.getByText('Export'));

    await waitFor(() =>
      expect(screen.getByTestId('state').textContent).toContain('idle'),
    );
    expect(downloaded).toBe('resume.pdf');
    expect(window.print).not.toHaveBeenCalled();
  });

  it('falls back to the browser’s print when the renderer is unavailable', async () => {
    render(
      <Harness
        client={clientWith(async () => {
          throw new ExportError('down', 'unavailable');
        })}
      />,
    );

    fireEvent.click(screen.getByText('Export'));

    await waitFor(() => expect(window.print).toHaveBeenCalledOnce());
    expect(screen.getByTestId('state').textContent).toContain('fell-back');
    expect(screen.getByTestId('message').textContent).toContain('print');
  });

  it('falls back when a render fails outright', async () => {
    render(
      <Harness
        client={clientWith(async () => {
          throw new ExportError('boom', 'failed');
        })}
      />,
    );

    fireEvent.click(screen.getByText('Export'));

    await waitFor(() => expect(window.print).toHaveBeenCalledOnce());
  });

  /*
   * An answer, not a failure. Printing anyway would hand over exactly the thing
   * the plan gates, so this is the one error that must NOT fall back.
   */
  it('does not print for an unentitled account', async () => {
    render(
      <Harness
        client={clientWith(async () => {
          throw new ExportError('nope', 'not_entitled');
        })}
      />,
    );

    fireEvent.click(screen.getByText('Export'));

    await waitFor(() =>
      expect(screen.getByTestId('state').textContent).toContain('failed'),
    );
    expect(window.print).not.toHaveBeenCalled();
    expect(screen.getByTestId('message').textContent).toContain('plan');
  });
});
