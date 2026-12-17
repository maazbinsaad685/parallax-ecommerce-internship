// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import MediaBoundary from './MediaBoundary';
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it('contains a model-load/render error and keeps the surrounding product usable', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  function BrokenModel() {
    throw new Error('Model download failed');
  }
  render(
    React.createElement(
      'div',
      null,
      React.createElement(
        MediaBoundary,
        {
          fallback: React.createElement(
            'p',
            { role: 'status' },
            'Product images available',
          ),
        },
        React.createElement(BrokenModel),
      ),
      React.createElement('button', null, 'Add to Cart'),
    ),
  );
  expect(screen.getByRole('status').textContent).toBe('Product images available');
  expect(screen.getByRole('button', { name: 'Add to Cart' }).disabled).toBe(false);
});
