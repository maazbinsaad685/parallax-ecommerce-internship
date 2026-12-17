import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

it('parses the local glTF model into a usable mesh', async () => {
  globalThis.ProgressEvent ||= class {
    constructor(type, fields) {
      this.type = type;
      Object.assign(this, fields);
    }
  };
  const text = readFileSync('public/models/basketball.gltf', 'utf8');
  const gltf = await new GLTFLoader().parseAsync(text, '');
  let vertices = 0;
  gltf.scene.traverse((node) => {
    if (node.isMesh) {
      vertices += node.geometry.attributes.position.count;
      expect(node.geometry.index.count).toBeGreaterThan(0);
      expect(node.material).toBeTruthy();
      node.geometry.dispose();
      node.material.dispose();
    }
  });
  expect(vertices).toBeGreaterThan(100);
  expect(vertices).toBeLessThan(10000);
});
