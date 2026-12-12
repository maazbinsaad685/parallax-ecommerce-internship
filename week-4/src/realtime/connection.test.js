import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectInventory, retryDelay } from './connection.js';
import { QueryClient } from '@tanstack/react-query';
import { acceptStocks, withLiveStock } from './stockCache.js';

class Socket {
  static instances = [];
  constructor() {
    Socket.instances.push(this);
  }
  close() {
    this.onclose?.();
  }
  send() {}
}
afterEach(() => {
  vi.useRealTimers();
  Socket.instances = [];
});
const message = (version, stocks = { 11: 4 }, session = 'session') => ({
  data: JSON.stringify({ type: 'INVENTORY', session, version, stocks }),
});
describe('inventory connection', () => {
  it('connects once, validates messages and ignores duplicates/stale versions', () => {
    const receive = vi.fn();
    const status = vi.fn();
    const client = connectInventory('ws://test', receive, status, Socket);
    expect(Socket.instances).toHaveLength(1);
    const socket = Socket.instances[0];
    socket.onopen();
    expect(status).toHaveBeenLastCalledWith('Connected');
    socket.onmessage(message(2));
    socket.onmessage(message(1));
    socket.onmessage(message(2));
    socket.onmessage(message(3, { 11: -1 }));
    socket.onmessage({ data: 'broken' });
    expect(receive).toHaveBeenCalledTimes(1);
    socket.onmessage(message(0, { 11: 7 }, 'new-server'));
    expect(receive).toHaveBeenLastCalledWith({ 11: 7 });
    client.stop();
  });
  it('retries with backoff, resets after opening, and cancels on cleanup', () => {
    vi.useFakeTimers();
    const client = connectInventory('ws://test', vi.fn(), vi.fn(), Socket);
    Socket.instances[0].close();
    vi.advanceTimersByTime(1000);
    expect(Socket.instances).toHaveLength(2);
    Socket.instances[1].close();
    vi.advanceTimersByTime(1000);
    expect(Socket.instances).toHaveLength(2);
    vi.advanceTimersByTime(1000);
    expect(Socket.instances).toHaveLength(3);
    Socket.instances[2].onopen();
    Socket.instances[2].close();
    vi.advanceTimersByTime(1000);
    expect(Socket.instances).toHaveLength(4);
    client.stop();
    vi.advanceTimersByTime(60000);
    expect(Socket.instances).toHaveLength(4);
  });
  it('caps exponential delays and applies bounded jitter', () => {
    expect([0, 1, 2, 3].map((n) => retryDelay(n, () => 1))).toEqual([
      1000, 2000, 4000, 8000,
    ]);
    expect(retryDelay(50, () => 1)).toBe(30000);
    expect(retryDelay(0, () => 0)).toBe(800);
  });
  it('reconciles React Query data and late HTTP responses', () => {
    const client = new QueryClient();
    client.setQueryData(['products', 'all'], [{ id: 11, stock: 88 }]);
    acceptStocks({ 11: 2 });
    client.setQueriesData({ queryKey: ['products'] }, (data) => data.map(withLiveStock));
    expect(client.getQueryData(['products', 'all'])[0].stock).toBe(2);
    expect(withLiveStock({ id: 11, stock: 88 }).stock).toBe(2);
    acceptStocks({});
  });
});

it('keeps checkout and cart state when the transport drops', async () => {
  const { createActor } = await import('xstate');
  const { checkoutMachine } = await import('../state/checkoutMachine.js');
  const actor = createActor(checkoutMachine).start();
  const items = [{ id: 11, stock: 4, quantity: 1 }];
  const shipping = {
    name: 'Test Person',
    email: 'test@example.com',
    phone: '03001234567',
    address: '123 Test Street',
    city: 'Karachi',
    country: 'Pakistan',
    postalCode: '75500',
  };
  actor.send({ type: 'NEXT', items });
  actor.send({ type: 'NEXT', shipping });
  const before = actor.getSnapshot().context;
  const connection = connectInventory('ws://test', vi.fn(), vi.fn(), Socket);
  Socket.instances[0].onopen();
  Socket.instances[0].close();
  expect(actor.getSnapshot().value).toBe('payment');
  expect(actor.getSnapshot().context).toEqual(before);
  connection.stop();
  actor.stop();
});
