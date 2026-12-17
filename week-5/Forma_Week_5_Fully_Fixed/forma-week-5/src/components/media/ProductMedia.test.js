// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ProductMedia from './ProductMedia';
import { supportsWebGL } from './mediaSupport.js';

vi.mock('./mediaSupport.js', async (original) => ({
  ...(await original()),
  supportsWebGL: vi.fn(() => true),
}));
vi.mock('./Product3DViewer', () => ({
  default: ({ product, onError }) =>
    React.createElement(
      'div',
      null,
      React.createElement('p', null, product.title + ' model'),
      React.createElement(
        'button',
        { onClick: () => onError('3D rendering stopped.') },
        'Lose context',
      ),
    ),
}));
const product = {
  id: 140,
  title: 'Basketball',
  image: '/images/140.webp',
  images: ['/images/140.webp', '/images/second.webp'],
  model3d: '/models/ball.gltf',
};
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it('keeps the gallery for products without models', () => {
  render(React.createElement(ProductMedia, { product: { ...product, id: -1 } }));
  expect(screen.queryByRole('button', { name: '3D View' })).toBeNull();
  expect(screen.getByAltText('Basketball, view 1')).toBeTruthy();
});
it('switches media without changing the product or its gallery', async () => {
  const before = structuredClone(product);
  render(React.createElement(ProductMedia, { product }));
  fireEvent.click(screen.getByRole('button', { name: '3D View' }));
  expect(await screen.findByText('Basketball model')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Images', exact: true }));
  expect(screen.getByAltText('Basketball, view 1')).toBeTruthy();
  expect(product).toEqual(before);
});
it('falls back accessibly when WebGL is unsupported', () => {
  supportsWebGL.mockReturnValueOnce(false);
  render(React.createElement(ProductMedia, { product }));
  fireEvent.click(screen.getByRole('button', { name: '3D View' }));
  expect(screen.getByRole('status').textContent).toContain('unavailable');
  expect(screen.getByAltText('Basketball, view 1')).toBeTruthy();
});
it('restores images after context loss', async () => {
  render(React.createElement(ProductMedia, { product }));
  fireEvent.click(screen.getByRole('button', { name: '3D View' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Lose context' }));
  expect(screen.getByRole('status').textContent).toContain('rendering stopped');
  expect(screen.getByAltText('Basketball, view 1')).toBeTruthy();
});
