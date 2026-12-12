import { createActor } from 'xstate';
import { cartMachine } from './cartMachine.js';

export function applyCartEvent(items, event) {
  const actor = createActor(cartMachine, {
    input: { saved: JSON.stringify(items) },
  }).start();
  actor.send({ type: 'SYNC_CART', items, pending: 0 });
  actor.send(event);
  const result = actor.getSnapshot().context;
  actor.stop();
  return result;
}

export function createCartQueue(actor, request, feedback) {
  let confirmed = actor.getSnapshot().context.items;
  let queue = [];
  let running = false;
  let stocks = null;
  const reconcile = (items) =>
    items.map((item) => ({
      ...item,
      stock: stocks?.[item.id] ?? item.stock,
    }));
  const publish = () => {
    const items = queue.reduce(
      (current, entry) => applyCartEvent(current, entry.event).items,
      confirmed,
    );
    actor.send({ type: 'SYNC_CART', items: reconcile(items), pending: queue.length });
  };
  const drain = async () => {
    if (running) return;
    running = true;
    while (queue.length) {
      const entry = queue[0];
      try {
        const result = await request({
          items: confirmed,
          event: entry.event,
          fail: entry.fail,
        });
        confirmed = reconcile(result.items);
        feedback(entry.message, false);
      } catch (error) {
        feedback(error.message + ' Your change was rolled back.', true);
      }
      queue.shift();
      publish();
    }
    running = false;
  };
  return {
    inventory(next) {
      stocks = next;
      confirmed = reconcile(confirmed);
      publish();
    },
    send(event, message, fail = false) {
      const result = applyCartEvent(actor.getSnapshot().context.items, event);
      if (result.rejected) {
        feedback('Invalid quantity, unavailable product, or stock limit reached.', true);
        return;
      }
      queue.push({ event, message, fail });
      publish();
      void drain();
    },
    clear() {
      if (queue.length) return;
      confirmed = [];
      publish();
    },
  };
}
