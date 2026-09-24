/**
 * "a role", but "an entry".
 *
 * The nouns come from the domain's own catalog (`COLLECTIONS`), so a control
 * that writes `Add a ${noun}` reads correctly for most of them and wrongly for
 * the one that begins with a vowel — which is exactly what shipped: the
 * candidate's own sections offered "Add a entry".
 *
 * A sound test rather than a letter test would need a dictionary; every noun
 * this catalog holds, and every one it is likely to hold, is regular.
 */
export function withArticle(noun: string): string {
  return `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;
}
