import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/*
 * The compiler proves every key the code calls exists. It cannot prove the
 * Spanish catalog keeps up with the English one: a key missing from `es.json`
 * compiles, and silently renders English to a Spanish reader. These checks do.
 */

const DIR = [
  resolve(process.cwd(), 'messages'),
  resolve(process.cwd(), 'apps/web/messages'),
].find((dir) => existsSync(dir)) as string;

type Variant = { match: Record<string, string> };
type Message = string | Variant[];

const load = (locale: string): Record<string, Message> => {
  const { $schema: _schema, ...messages } = JSON.parse(
    readFileSync(resolve(DIR, `${locale}.json`), 'utf8'),
  );
  return messages;
};

const en = load('en');
const es = load('es');

const texts = (message: Message): string[] =>
  typeof message === 'string'
    ? [message]
    : message.flatMap((variant) => Object.values(variant.match));

const placeholders = (message: Message): Set<string> =>
  new Set(texts(message).flatMap((t) => t.match(/\{\w+\}/g) ?? []));

describe('the message catalogs', () => {
  it('carry the same keys in every language', () => {
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
  });

  it('use only the placeholders the English message is given', () => {
    for (const [key, message] of Object.entries(es)) {
      const allowed = placeholders(en[key]);
      for (const name of placeholders(message)) {
        expect(allowed.has(name), `${key} uses ${name}`).toBe(true);
      }
    }
  });
});
