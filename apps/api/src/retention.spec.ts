import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DATA_INVENTORY } from '@resumegraph/core';

/**
 * The data inventory in `libs/core` is only a source of truth if nothing can
 * store data around it (`data-retention`, #28). These read the source rather
 * than a list someone maintains, so a new collection or storage prefix fails
 * here until its retention is declared.
 */

const SRC = resolve(__dirname);
const ROOT = resolve(__dirname, '../../..');

/** Product configuration, identical for every account — not data about anyone. */
const NOT_ACCOUNT_DATA = new Set(['templates']);

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return name === 'dev' || name === 'testing' ? [] : sources(path);
    }
    return path.endsWith('.ts') && !path.endsWith('.spec.ts') ? [path] : [];
  });
}

const code = sources(SRC).map((path) => readFileSync(path, 'utf8'));
const declared = new Set<string>(DATA_INVENTORY.map((s) => s.store));

describe('the data inventory covers every store', () => {
  it('declares every Firestore collection the API writes', () => {
    const collections = new Set<string>();
    for (const text of code) {
      for (const [, name] of text.matchAll(/collection\('([a-z_]+)'\)/g)) {
        collections.add(name);
      }
      for (const [, constant, name] of text.matchAll(
        /const ([A-Z_]+) = '([a-z_]+)';/g,
      )) {
        if (text.includes(`collection(${constant})`)) collections.add(name);
      }
    }
    // The scan must be finding something, or it proves nothing.
    expect(collections).toContain('payment_events');

    const undeclared = [...collections].filter(
      (c) => !declared.has(c) && !NOT_ACCOUNT_DATA.has(c),
    );
    expect(undeclared).toEqual([]);
  });

  it('declares every storage prefix the API writes under', () => {
    const prefixes = new Set<string>();
    for (const text of code) {
      for (const m of text.matchAll(/`([a-z]+)\/\$\{/g)) prefixes.add(m[1]);
    }
    expect(prefixes).toContain('exports');
    const undeclared = [...prefixes].filter(
      (p) => !declared.has(`storage:${p}/`),
    );
    expect(undeclared).toEqual([]);
  });
});

describe('retention is enforced by the platform', () => {
  it('declares exactly one TTL policy per inventory TTL field', () => {
    const indexes = JSON.parse(
      readFileSync(join(ROOT, 'firestore.indexes.json'), 'utf8'),
    ) as {
      fieldOverrides: {
        collectionGroup: string;
        fieldPath: string;
        ttl?: boolean;
      }[];
    };
    const deployed = indexes.fieldOverrides
      .filter((o) => o.ttl)
      .map((o) => `${o.collectionGroup}.${o.fieldPath}`)
      .sort();
    const expected = DATA_INVENTORY.flatMap((s) =>
      'ttl_field' in s ? [`${s.store}.${s.ttl_field}`] : [],
    ).sort();
    expect(deployed).toEqual(expected);
  });

  it('expires every storage prefix in the bucket lifecycle', () => {
    const lifecycle = JSON.parse(
      readFileSync(join(ROOT, 'storage.lifecycle.json'), 'utf8'),
    ) as { rule: { condition: { age: number; matchesPrefix: string[] } }[] };
    const ageOf = (prefix: string) =>
      lifecycle.rule.find((r) => r.condition.matchesPrefix.includes(prefix))
        ?.condition.age;
    expect(ageOf('exports/')).toBe(30);
    expect(ageOf('resumes/')).toBe(1);
  });
});
