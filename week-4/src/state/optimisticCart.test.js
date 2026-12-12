import { describe, expect, it } from 'vitest';
import { createActor } from 'xstate';
import { cartMachine } from './cartMachine.js';
import { applyCartEvent, createCartQueue } from './optimisticCart.js';
import { totalCents } from '../utils/cart.js';

const product = {
  id: 1,
  title: 'Shirt',
  image: '/shirt.webp',
  price: 10,
  stock: 5,
  variants: { size: ['S', 'M'] },
};
const add = { type: 'ADD_ITEM', product, variants: { size: 'M' }, quantity: 2 };
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
function harness() {
  const actor = createActor(cartMachine).start();
  const requests = [];
  const queue = createCartQueue(
    actor,
    (body) =>
      new Promise((resolve, reject) => {
        requests.push({ body, resolve, reject });
      }),
    () => {},
  );
  return { actor, queue, requests, items: () => actor.getSnapshot().context.items };
}
describe('optimistic request queue', () => {
  it('updates immediately, then confirms totals and variants', async () => {
    const h = harness();
    h.queue.send(add, 'Added');
    expect(totalCents(h.items())).toBe(2000);
    expect(h.actor.getSnapshot().context.pending).toBe(1);
    h.requests[0].resolve({ items: h.items() });
    await flush();
    expect(h.items()[0].variants).toEqual({ size: 'M' });
    expect(h.actor.getSnapshot().context.pending).toBe(0);
  });
  it('rolls back failed additions without losing later queued actions', async () => {
    const h = harness();
    h.queue.send(add, 'Added');
    h.queue.send({ ...add, variants: { size: 'S' } }, 'Added');
    h.requests[0].reject(new Error('Offline'));
    await flush();
    expect(h.items()).toHaveLength(1);
    expect(h.items()[0].variants.size).toBe('S');
    const request = h.requests[1];
    request.resolve(applyCartEvent(request.body.items, request.body.event));
    await flush();
    expect(totalCents(h.items())).toBe(2000);
  });
  for (const type of [
    'REMOVE_ITEM',
    'INCREASE_QUANTITY',
    'DECREASE_QUANTITY',
    'SET_QUANTITY',
  ]) {
    for (const failed of [false, true]) {
      it(type + (failed ? ' rolls back' : ' succeeds'), async () => {
        const h = harness();
        h.queue.send(add, 'Added');
        h.requests[0].resolve({ items: h.items() });
        await flush();
        const before = h.items();
        h.queue.send({ type, key: before[0].key, quantity: 4 }, 'Updated');
        expect(h.items()).not.toEqual(before);
        const request = h.requests[1];
        if (failed) request.reject(new Error('Failed'));
        else request.resolve(applyCartEvent(request.body.items, request.body.event));
        await flush();
        if (failed) expect(h.items()).toEqual(before);
        else expect(h.items()).not.toEqual(before);
      });
    }
  }
  it('rejects stock violations without requesting the server', () => {
    const h = harness();
    h.queue.send({ ...add, quantity: 6 }, 'Added');
    expect(h.requests).toHaveLength(0);
    expect(h.items()).toEqual([]);
  });
});

it('retains overstock items during snapshots, rollback and restoration', async () => {
  const h = harness();
  h.queue.send(add, 'Added');
  h.requests[0].resolve({ items: h.items() });
  await flush();
  h.queue.inventory({ 1: 0 });
  expect(h.items()[0].quantity).toBe(2);
  expect(h.items()[0].stock).toBe(0);
  const restored = createActor(cartMachine, {
    input: { saved: JSON.stringify(h.items()) },
  }).start();
  expect(restored.getSnapshot().context.items).toEqual(h.items());
  h.queue.send({ type: 'REMOVE_ITEM', key: h.items()[0].key }, 'Removed');
  h.requests[1].reject(new Error('Failed'));
  await flush();
  expect(h.items()[0].quantity).toBe(2);
  expect(h.items()[0].stock).toBe(0);
  restored.stop();
});
