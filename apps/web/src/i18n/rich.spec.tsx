import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { rich } from './rich.js';

describe('a translated sentence with elements in it', () => {
  it('puts each element where the sentence places its slot', () => {
    const { container } = render(
      <p>
        {rich(({ who }: { who: string }) => `Usaremos ${who}: todo lo tuyo.`, {
          who: <strong>tu perfil</strong>,
        })}
      </p>,
    );
    expect(container.innerHTML).toBe(
      '<p>Usaremos <strong>tu perfil</strong>: todo lo tuyo.</p>',
    );
  });
});
