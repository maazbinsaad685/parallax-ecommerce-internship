import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { afterAll, beforeAll, expect, it } from 'vitest';
import WebSocket from 'ws';
import products from '../data/products.json' with { type: 'json' };

let server;
const base = 'http://127.0.0.1:3099';
const clients = [];
const next = (socket) => once(socket, 'message').then(([data]) => JSON.parse(data));
async function connect() {
  const socket = new WebSocket('ws://127.0.0.1:3099/live');
  clients.push(socket);
  const snapshot = await next(socket);
  return { socket, snapshot };
}
const post = (path, body) =>
  fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
beforeAll(async () => {
  server = spawn(process.execPath, ['server/index.js'], {
    env: { ...process.env, PORT: '3099' },
    stdio: 'pipe',
  });
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const response = await fetch(base + '/api/products');
      if (response.ok) return;
    } catch {
      /* Wait for the test server to start. */
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Test server did not start.');
}, 15000);
afterAll(async () => {
  clients.forEach((socket) => socket.terminate());
  if (server) {
    const closed = once(server, 'exit');
    server.kill();
    await closed;
  }
});
it('broadcasts shared stock to two clients and reconciles after forced disconnect', async () => {
  const a = await connect();
  const b = await connect();
  expect(a.snapshot.type).toBe('INVENTORY');
  const first = next(a.socket);
  const second = next(b.socket);
  expect((await post('/api/dev/stock', { id: 11, stock: 8 })).ok).toBe(true);
  const [one, two] = await Promise.all([first, second]);
  expect(one).toEqual(two);
  expect(one.stocks[11]).toBe(8);
  const closed = once(a.socket, 'close');
  a.socket.send(JSON.stringify({ type: 'DEV_DROP' }));
  await closed;
  await post('/api/dev/stock', { id: 11, stock: 3 });
  const reconnected = await connect();
  expect(reconnected.snapshot.stocks[11]).toBe(3);
  expect(reconnected.snapshot.version).toBeGreaterThan(one.version);
});
it('validates orders atomically, broadcasts success, and deduplicates retry', async () => {
  const product = products.find((p) => p.id === 11);
  const order = {
    requestId: 'shared-test-order',
    scenario: 'success',
    shipping: {
      name: 'Test Customer',
      email: 'test@example.com',
      phone: '03001234567',
      address: '123 Test Road',
      city: 'Karachi',
      postalCode: '75500',
      country: 'Pakistan',
    },
    items: [
      {
        id: 11,
        quantity: 1,
        variants: Object.fromEntries(
          Object.entries(product.variants).map(([key, values]) => [key, values[0]]),
        ),
      },
    ],
  };
  await post('/api/dev/stock', { id: 11, stock: 1 });
  const { socket } = await connect();
  const update = next(socket);
  const response = await post('/api/orders', order);
  expect(response.status).toBe(201);
  const result = await response.json();
  expect((await update).stocks[11]).toBe(0);
  const retry = await post('/api/orders', order);
  expect((await retry.json()).id).toBe(result.id);
  const declined = await post('/api/orders', { ...order, requestId: 'second' });
  expect(declined.status).toBe(409);
  expect((await connect()).snapshot.stocks[11]).toBe(0);
});
it('rejects invalid inventory input', async () => {
  expect((await post('/api/dev/stock', { id: 11, stock: -1 })).status).toBe(400);
});
