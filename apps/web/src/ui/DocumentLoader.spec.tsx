import { render, screen } from '@testing-library/react';
import { DocumentLoader } from './DocumentLoader.js';
import { LoadingState } from './LoadingState.js';

/**
 * The resume loader.
 *
 * What matters here is not how it looks — a browser decides that — but that it
 * says the same thing to a screen reader that the spinner does, and that the
 * drawing itself says nothing. An illustrated indicator is worth nothing if it
 * costs the announcement the plain one made.
 */
describe('DocumentLoader', () => {
  it('announces what is happening, and the drawing says nothing', () => {
    const { container } = render(
      <DocumentLoader label="Loading this resume" />,
    );

    const status = screen.getByRole('status');
    expect(status.textContent).toBe('Loading this resume');
    // The art is decoration; the label is the message.
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
    expect(container.querySelector('svg')?.textContent).toBe('');
  });

  it('contributes nothing when the surrounding panel already announces', () => {
    /*
     * The tailoring flow wraps this in an `aria-live` region with its own
     * caption. Without `decorative` a screen reader hears "Loading" and then
     * "Writing your tailored resume…" — the first is noise.
     */
    const { container } = render(<DocumentLoader decorative />);
    expect(container.querySelector('[role="status"]')).toBeNull();
    expect(container.textContent).toBe('');
    // Still drawn, still hidden from the accessibility tree.
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });

  it('renders inline SVG rather than an image', () => {
    // Chrome freezes SVG-as-image at time zero, so a referenced file would show
    // a still frame and never animate. Inlining is what makes it move.
    const { container } = render(<DocumentLoader />);
    expect(container.querySelector('svg')).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
  });
});

describe('LoadingState', () => {
  it('draws a resume, and never a spinner', () => {
    const { container } = render(<LoadingState label="Loading your resumes" />);
    expect(container.querySelector('.ui-docload')).toBeTruthy();
    expect(container.querySelector('.ui-spinner')).toBeNull();
    // The label survives the swap — that is the whole contract.
    expect(screen.getByRole('status').textContent).toBe('Loading your resumes');
  });

  it('is the same wait wherever it is used', () => {
    /*
     * There is one indicator and one class, so no caller can pick the wrong
     * one. Where it centres is the container's business — `shell.css` positions
     * it inside the routed region, and a boot state fills the window — which is
     * a thing CSS can know and a call site cannot.
     */
    const page = render(<LoadingState />);
    const boot = render(<LoadingState label="Loading" />);
    const cls = (r: { container: HTMLElement }) =>
      r.container.querySelector('.ui-loading')?.className;

    expect(cls(page)).toBe(cls(boot));
    expect(cls(page)).not.toMatch(/--/);
  });
});
