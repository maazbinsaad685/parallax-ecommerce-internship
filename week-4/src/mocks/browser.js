import { setupWorker } from 'msw/browser';
import { http, passthrough } from 'msw';
export const worker = setupWorker(http.all('*/api/*', () => passthrough()));
