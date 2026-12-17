import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import products from '../../data/products.json' with { type: 'json' };

it('resolves every gallery asset locally and rejects byte-identical duplicates', () => {
  for (const product of products) {
    expect(Array.isArray(product.images)).toBe(true);
    expect(product.images).toContain(product.image);
    const hashes = product.images.map((ref) => {
      expect(ref.startsWith('/images/')).toBe(true);
      expect(existsSync('public' + ref)).toBe(true);
      const bytes = readFileSync('public' + ref);
      expect(bytes.subarray(0, 4).toString()).toBe('RIFF');
      expect(bytes.subarray(8, 12).toString()).toBe('WEBP');
      return createHash('sha256').update(bytes).digest('hex');
    });
    expect(new Set(hashes).size).toBe(product.images.length);
  }
});
it('links the basketball model and records genuine remaining image gaps', () => {
  const models = products.filter((product) => product.model3d);
  expect(models).toHaveLength(1);
  expect(models[0].id).toBe(140);
  expect(existsSync('public' + models[0].model3d)).toBe(true);
  expect(products.filter((product) => product.images.length >= 2)).toHaveLength(50);
  const audit = JSON.parse(readFileSync('media-audit.json', 'utf8'));
  expect(audit.missing).toHaveLength(10);
  expect(audit.invalid).toEqual([]);
});
