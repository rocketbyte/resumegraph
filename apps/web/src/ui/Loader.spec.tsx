import { render, screen } from '@testing-library/react';
import { Loader, type LoaderVariant } from './Loader.js';

/**
 * What matters here is not how it moves — a browser decides that — but that it
 * says the same thing to a screen reader whatever it draws, and that the
 * drawing itself says nothing.
 */
describe('Loader', () => {
  it('announces what is happening, and the drawing says nothing', () => {
    const { container } = render(<Loader label="Loading this resume" />);
    expect(screen.getByRole('status').textContent).toBe('Loading this resume');
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.textContent).toBe('');
  });

  it('contributes nothing when the surrounding panel already announces', () => {
    const { container } = render(<Loader decorative />);
    expect(container.querySelector('[role="status"]')).toBeNull();
    expect(container.textContent).toBe('');
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it.each<LoaderVariant>(['writing', 'thinking', 'pulse'])(
    'draws the logo for the %s variant',
    (variant) => {
      const { container } = render(<Loader variant={variant} />);
      const root = container.querySelector('.ui-loader');
      expect(root?.classList.contains(`ui-loader--${variant}`)).toBe(true);
      expect(container.querySelectorAll('.brand-mark__bar')).toHaveLength(3);
      expect(container.querySelector('.brand-mark__dot')).toBeTruthy();
    },
  );

  it('keeps two loaders on one screen from sharing gradients', () => {
    const { container } = render(
      <>
        <Loader />
        <Loader variant="pulse" size="xs" />
      </>,
    );
    const ids = [...container.querySelectorAll('linearGradient')].map(
      (g) => g.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
  });
});
