import { expect, it, vi } from 'vitest';
import { auditModels } from '../../../scripts/audit-product-models.mjs';
import { disposeModel } from './modelResources';

it('validates identity, geometry, framing, and uniqueness for all 60 models', async () => {
  const report = await auditModels();
  expect(report.completedProducts, JSON.stringify(report.invalidModels)).toBe(60);
  expect(report.pass).toBe(true);
});

it('disposes shared geometry, materials, textures, and image bitmaps exactly once', () => {
  const geometry = { dispose: vi.fn() };
  const bitmap = { close: vi.fn() };
  const texture = { isTexture: true, image: bitmap, dispose: vi.fn() };
  const material = { map: texture, dispose: vi.fn() };
  const mesh = { isMesh: true, geometry, material: [material, material] };
  disposeModel({
    traverse: (visit) => {
      visit(mesh);
      visit(mesh);
    },
  });
  for (const operation of [
    geometry.dispose,
    bitmap.close,
    texture.dispose,
    material.dispose,
  ])
    expect(operation).toHaveBeenCalledTimes(1);
});
