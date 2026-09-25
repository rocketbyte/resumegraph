import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LocaleSchema } from '@cvgs/core';
import { locales } from '../paraglide/runtime.js';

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
  it('cover exactly the locales core accepts', () => {
    expect([...locales].sort()).toEqual([...LocaleSchema.options].sort());
  });

  it('carry the same keys in every language', () => {
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
  });

  it('have no empty messages', () => {
    for (const [key, message] of [
      ...Object.entries(en),
      ...Object.entries(es),
    ]) {
      for (const text of texts(message)) {
        expect(text.trim(), key).not.toBe('');
      }
    }
  });

  it('use only the placeholders the English message is given', () => {
    for (const [key, message] of Object.entries(es)) {
      const allowed = placeholders(en[key]);
      for (const name of placeholders(message)) {
        expect(allowed.has(name), `${key} uses ${name}`).toBe(true);
      }
    }
  });

  it('pluralise in both languages or in neither', () => {
    for (const key of Object.keys(en)) {
      expect(typeof es[key], key).toBe(typeof en[key]);
    }
  });
});
