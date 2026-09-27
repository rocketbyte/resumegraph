import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { BrandMark } from './BrandMark.js';

/**
 * One logo, two apps, no import between them.
 *
 * `BrandMark` inlines the shapes from `apps/marketing/public/logo.svg`
 * because the workspace's boundaries give the two surfaces nowhere to share a
 * React component: `scope:web` and `scope:marketing` may not depend on each
 * other, and `scope:design` is CSS only. A copy is the only shape available —
 * so this is the test that keeps it a copy rather than a fork.
 *
 * It compares every drawn shape by its geometry: the sheet's outline and tilt,
 * the bars and the dot. Colours are left out on purpose — the app's follow the
 * theme through CSS, the file's are the light version — and so are attribute
 * order, formatting and ids.
 */
const CANDIDATES = [
  resolve(process.cwd(), '../../apps/marketing/public/logo.svg'),
  resolve(process.cwd(), 'apps/marketing/public/logo.svg'),
];

const GEOMETRY = [
  'd',
  'transform',
  'x',
  'y',
  'width',
  'height',
  'rx',
  'cx',
  'cy',
  'r',
];

function shapes(svg: string): string[] {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  return [...doc.querySelectorAll('path, rect, circle')].map(
    (el) =>
      `${el.tagName} ${GEOMETRY.flatMap((a) =>
        el.hasAttribute(a) ? [`${a}=${el.getAttribute(a)}`] : [],
      ).join(' ')}`,
  );
}

describe('BrandMark', () => {
  it('draws the same logo the landing page does', () => {
    const asset = CANDIDATES.find(existsSync);
    expect(asset, 'marketing logo.svg not found').toBeTruthy();

    const { container } = render(<BrandMark />);
    const drawn = shapes(container.innerHTML);
    expect(drawn.length).toBeGreaterThan(0);
    expect(drawn).toEqual(shapes(readFileSync(asset as string, 'utf8')));
  });

  it('gives each mark its own gradient', () => {
    const { container } = render(
      <>
        <BrandMark />
        <BrandMark />
      </>,
    );
    const ids = [...container.querySelectorAll('linearGradient')].map(
      (g) => g.id,
    );
    expect(ids.length).toBeGreaterThan(1);
    expect(new Set(ids).size).toBe(ids.length);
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
