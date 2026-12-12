import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { setupServer } from 'msw/node';
import { handlers, setInventoryStock, inventoryStocks } from '../src/mocks/handlers.js';

const mocks = setupServer(...handlers);
mocks.listen({ onUnhandledRequest: 'bypass' });
let version = 0;
const session = crypto.randomUUID();
const snapshot = () => ({
  type: 'INVENTORY',
  session,
  version,
  stocks: inventoryStocks(),
});
const broadcast = async () => {
  const message = JSON.stringify(await snapshot());
  sockets.clients.forEach((socket) => {
    if (socket.readyState === 1) socket.send(message);
  });
};
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (
      !/^\/api\/(products(\/\d+)?|orders|cart\/mutate|dev\/stock)$/.test(path) ||
      (path === '/api/dev/stock' && process.env.NODE_ENV === 'production')
    ) {
      res.writeHead(404).end();
      return;
    }
    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 100000) throw new Error('Request too large.');
    }
    if (path === '/api/dev/stock' && process.env.NODE_ENV !== 'production') {
      const input = JSON.parse(body);
      setInventoryStock(input.id, input.stock);
      version++;
      await broadcast();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end('{}');
      return;
    }
    const response = await fetch('http://mock.internal' + req.url, {
      method: req.method,
      headers: { 'Content-Type': 'application/json' },
      ...(body ? { body } : {}),
    });
    if (path === '/api/orders' && response.status === 201) {
      version++;
      await broadcast();
    }
    res.writeHead(response.status, { 'Content-Type': 'application/json' });
    res.end(await response.text());
  } catch (error) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: error.message }));
  }
});
const sockets = new WebSocketServer({ server, path: '/live', maxPayload: 1024 });
sockets.on('connection', async (socket) => {
  socket.on('message', (raw) => {
    try {
      const message = JSON.parse(raw.toString());
      if (message.type === 'DEV_DROP' && process.env.NODE_ENV !== 'production')
        socket.terminate();
    } catch {
      socket.close(1003, 'Invalid message');
    }
  });
  const message = await snapshot();
  if (socket.readyState === 1) socket.send(JSON.stringify(message));
});
server.listen(Number(process.env.PORT || 3001), '127.0.0.1');
