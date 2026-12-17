import { expect, it, vi } from 'vitest';
import { retireMockWorker } from './retireMockWorker';

it('retires only MSW registrations and reloads a previously controlled page', async () => {
  const mock = {
    active: { scriptURL: 'http://localhost/mockServiceWorker.js' },
    unregister: vi.fn(),
  };
  const unrelated = {
    active: { scriptURL: 'http://localhost/other-worker.js' },
    unregister: vi.fn(),
  };
  const reload = vi.fn();
  await retireMockWorker(
    {
      getRegistrations: async () => [mock, unrelated],
      controller: mock.active,
    },
    reload,
  );
  expect(mock.unregister).toHaveBeenCalledOnce();
  expect(unrelated.unregister).not.toHaveBeenCalled();
  expect(reload).toHaveBeenCalledOnce();
});
it('does not reload when no old MSW worker controls the page', async () => {
  const reload = vi.fn();
  expect(
    await retireMockWorker(
      { getRegistrations: async () => [], controller: null },
      reload,
    ),
  ).toBe(false);
  expect(reload).not.toHaveBeenCalled();
});
