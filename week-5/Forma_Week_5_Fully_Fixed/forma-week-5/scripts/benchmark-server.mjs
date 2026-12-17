import { fork } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { preview } from 'vite';

export const baseURL = 'http://127.0.0.1:4173';

export async function withProductionServer(run) {
  const backend = fork('server/index.js', [], {
    env: { ...process.env, NODE_ENV: 'production', PORT: '3171' },
  });
  let server;
  try {
    server = await preview({
      preview: {
        host: '127.0.0.1',
        port: 4173,
        strictPort: true,
        proxy: {
          '/api': 'http://127.0.0.1:3171',
          '/live': { target: 'ws://127.0.0.1:3171', ws: true },
        },
      },
    });
    for (let attempt = 0; attempt < 50; attempt++) {
      const response = await fetch(baseURL + '/api/products/140').catch(() => null);
      if (
        response?.ok &&
        response.headers.get('content-type')?.includes('application/json')
      ) {
        await run(baseURL);
        return;
      }
      await delay(200);
    }
    throw new Error('Production preview could not reach the API');
  } finally {
    if (server) await new Promise((done) => server.httpServer.close(done));
    backend.kill();
  }
}
