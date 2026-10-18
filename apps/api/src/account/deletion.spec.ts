import { describe, expect, it, vi } from 'vitest';
import { ERASABLE_STORES } from '@resumegraph/core';
import {
  createInMemoryDeletionLedger,
  createInMemoryFinancialHold,
  createInMemoryIdentityDirectory,
} from '../dev/memory.js';
import type { ReportFailure } from '../failures.js';
import {
  makeAccountDeletion,
  type ContentStore,
  type Erasers,
} from './deletion.js';

const MINUTE = 60 * 1000;

/** Erasers over a fake account: each store holds `count` records until erased. */
function fakeAccount(initial = 1) {
  const held = new Map<ContentStore, number>();
  const order: string[] = [];
  const erasers = Object.fromEntries(
    ERASABLE_STORES.filter((s) => s !== 'auth').map((store) => {
      held.set(store as ContentStore, initial);
      return [
        store,
        async () => {
          order.push(store);
          const count = held.get(store as ContentStore) ?? 0;
          held.set(store as ContentStore, 0);
          return count;
        },
      ];
    }),
  ) as unknown as Erasers;
  return { erasers, held, order };
}

function setup(options: { cancel?: () => Promise<void> } = {}) {
  let clock = new Date('2026-09-25T10:00:00Z');
  const account = fakeAccount();
  const ledger = createInMemoryDeletionLedger();
  const identity = createInMemoryIdentityDirectory();
  const financialHold = createInMemoryFinancialHold();
  const calls: string[] = [];
  const reportFailure = vi.fn<ReportFailure>(async () => 'ref-1');
  const deletion = makeAccountDeletion({
    ledger,
    identity: {
      suspend: async (uid) => {
        calls.push('suspend');
        await identity.suspend(uid);
      },
      remove: async (uid) => {
        calls.push('remove');
        await identity.remove(uid);
      },
      isAnonymous: (uid) => identity.isAnonymous(uid),
    },
    erasers: account.erasers,
    financialHold,
    cancelSubscription: async () => {
      calls.push('cancel');
      await options.cancel?.();
    },
    reportFailure,
    now: () => clock,
  });
  return {
    deletion,
    account,
    ledger,
    identity,
    financialHold,
    calls,
    reportFailure,
    advance: (ms: number) => {
      clock = new Date(clock.getTime() + ms);
    },
  };
}

describe('account deletion', () => {
  it('suspends, cancels billing, erases everything, holds finances, and removes the identity last', async () => {
    const t = setup();

    expect(await t.deletion.request('u1')).toEqual({ status: 'erased' });

    expect(t.calls).toEqual(['suspend', 'cancel', 'remove']);
    expect([...t.account.held.values()].every((n) => n === 0)).toBe(true);
    expect(t.financialHold.held.get('u1')?.toISOString()).toBe(
      '2036-09-25T10:00:00.000Z',
    );
    const record = await t.ledger.get('u1');
    expect(record?.status).toBe('final_pass');
    expect(record?.erased['runs']).toBe(1);
  });

  it('erases content before the account records that say whose it is', async () => {
    const t = setup();
    await t.deletion.request('u1');
    expect(t.account.order.indexOf('runs')).toBeLessThan(
      t.account.order.indexOf('users'),
    );
  });

  it('erases nothing while billing cannot be stopped, and finishes once it can', async () => {
    let providerUp = false;
    const t = setup({
      cancel: async () => {
        if (!providerUp) throw new Error('provider down');
      },
    });

    expect(await t.deletion.request('u1')).toEqual({
      status: 'scheduled',
      reference: 'ref-1',
    });
    expect(t.identity.suspended.has('u1')).toBe(true);
    expect(t.account.held.get('runs')).toBe(1);
    expect(t.reportFailure).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({
        process: 'account.delete',
        step: 'cancel_subscription',
        ownerId: 'u1',
        retry: 'server',
      }),
    );

    providerUp = true;
    t.advance(59 * MINUTE);
    expect(await t.deletion.sweep()).toBe(0);
    t.advance(2 * MINUTE);
    expect(await t.deletion.sweep()).toBe(1);

    expect(t.account.held.get('runs')).toBe(0);
    expect(t.identity.removed.has('u1')).toBe(true);
  });

  it('makes a final pass after every earlier token has expired, then completes', async () => {
    const t = setup();
    await t.deletion.request('u1');

    // A stale tab recreates the profile with a token that is still valid.
    t.account.held.set('users', 1);

    t.advance(60 * MINUTE);
    await t.deletion.sweep();
    expect((await t.ledger.get('u1'))?.status).toBe('final_pass');

    t.advance(6 * MINUTE);
    await t.deletion.sweep();
    const record = await t.ledger.get('u1');
    expect(t.account.held.get('users')).toBe(0);
    expect(record?.status).toBe('completed');
    expect(record?.due_at).toBeUndefined();
    expect(record?.erased['users']).toBe(2);
  });

  it('continues the same deletion when asked twice', async () => {
    let fail = true;
    const t = setup({
      cancel: async () => {
        if (fail) throw new Error('down');
      },
    });
    await t.deletion.request('u1');
    fail = false;
    expect(await t.deletion.request('u1')).toEqual({ status: 'erased' });
    expect(t.ledger.all()).toHaveLength(1);
    expect(await t.deletion.request('u1')).toEqual({ status: 'erased' });
  });

  it('keeps no content in the ledger', async () => {
    const t = setup();
    await t.deletion.request('u1');
    const record = await t.ledger.get('u1');
    expect(Object.keys(record ?? {}).sort()).toEqual(
      [
        'attempts',
        'due_at',
        'erased',
        'identity_removed_at',
        'requested_at',
        'status',
        'uid',
      ].sort(),
    );
  });
});
