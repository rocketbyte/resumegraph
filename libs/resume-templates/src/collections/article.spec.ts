import { describe, expect, it } from 'vitest';
import { COLLECTIONS } from '@cvgs/core';
import { withArticle } from './article.js';

/**
 * The defect this exists for shipped: the candidate's own sections offered
 * "Add a entry", because every control wrote `a ${noun}` and one noun in the
 * catalog begins with a vowel.
 */
describe('naming one of something', () => {
  it.each([
    ['role', 'a role'],
    ['qualification', 'a qualification'],
    ['skills group', 'a skills group'],
    ['entry', 'an entry'],
    ['achievement', 'an achievement'],
  ])('writes %s as "%s"', (noun, expected) => {
    expect(withArticle(noun)).toBe(expected);
  });

  /* Every noun the catalog actually holds, so a new collection cannot quietly
     reintroduce the fault. */
  it('reads correctly for every noun the domain names', () => {
    for (const { noun } of Object.values(COLLECTIONS)) {
      const article = withArticle(noun).split(' ')[0];
      expect(article, noun).toBe(/^[aeiou]/i.test(noun) ? 'an' : 'a');
    }
  });
});
