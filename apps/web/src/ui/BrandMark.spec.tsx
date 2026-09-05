import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { BrandMark } from './BrandMark.js';

/**
 * One logo, two apps, no import between them.
 *
 * `BrandMark` inlines the paths from `apps/marketing/public/favicon.svg`
 * because the workspace's boundaries give the two surfaces nowhere to share a
 * React component: `scope:web` and `scope:marketing` may not depend on each
 * other, and `scope:design` is CSS only. A copy is the only shape available —
 * so this is the test that keeps it a copy rather than a fork.
 *
 * It compares the `d` attributes, which is the logo's actual shape. Attribute
 * order, formatting and the SVG's own wrapper are free to differ; the drawing
 * is not.
 */
const CANDIDATES = [
  resolve(process.cwd(), '../../apps/marketing/public/favicon.svg'),
  resolve(process.cwd(), 'apps/marketing/public/favicon.svg'),
];

const paths = (svg: string) =>
  [...svg.matchAll(/\sd="([^"]+)"/g)].map(([, d]) =>
    d.replace(/\s+/g, ' ').trim(),
  );

describe('BrandMark', () => {
  it('draws the same logo the landing page does', () => {
    const asset = CANDIDATES.find(existsSync);
    expect(asset, 'marketing favicon.svg not found').toBeTruthy();

    const { container } = render(<BrandMark />);
    expect(paths(container.innerHTML)).toEqual(
      paths(readFileSync(asset as string, 'utf8')),
    );
  });

  it('is decoration beside the product name, and nameable on its own', () => {
    // Beside the wordmark the mark says nothing a screen reader needs twice.
    const { container, rerender } = render(<BrandMark />);
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe(
      'true',
    );

    rerender(<BrandMark label="Resume Graph" />);
    expect(screen.getByRole('img', { name: 'Resume Graph' })).toBeTruthy();
  });
});
