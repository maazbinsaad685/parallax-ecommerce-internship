import { afterEach, expect, it, vi } from 'vitest';
import { handleStoreRequest, resetMockStore } from './handlers.js';

afterEach(() => {
  vi.restoreAllMocks();
  resetMockStore();
});
it('dispatches API requests without a fake-host network fetch', async () => {
  const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('DNS failed'));
  const response = await handleStoreRequest(
    new Request('http://localhost/api/products/140'),
  );
  expect(response.status).toBe(200);
  expect((await response.json()).title).toBe('Basketball');
  expect(fetch).not.toHaveBeenCalled();
});
it('does not handle navigation or model assets as API requests', async () => {
  for (const path of ['/products/140', '/models/basketball.gltf']) {
    const response = await handleStoreRequest(new Request('http://localhost' + path));
    expect(response.status).toBe(404);
  }
});
