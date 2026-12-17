import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { Box3, PerspectiveCamera, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import products from '../src/data/products.json' with { type: 'json' };
import registry from '../src/data/productModels.json' with { type: 'json' };
import { disposeModel } from '../src/components/media/modelResources.js';

globalThis.ProgressEvent ??= class extends Event {
  constructor(type, properties) {
    super(type);
    Object.assign(this, properties);
  }
};

export async function auditModels() {
  const report = {
    totalProducts: products.length,
    completedProducts: 0,
    missingModels: [],
    invalidModels: [],
    duplicateAssetWarnings: [],
    models: [],
    unexpectedAssignments: Object.keys(registry).filter(
      (key) => !products.some(({ id }) => String(id) === key),
    ),
  };
  const hashes = new Map();
  for (const product of products) {
    const { id, title, category, images } = product;
    const entry = { id, title, category, images, previousModel: product.model3d ?? null };
    report.models.push(entry);
    const model = registry[id];
    if (!model) {
      report.missingModels.push(id);
      continue;
    }
    Object.assign(entry, model);
    let scene;
    try {
      if (
        model.id !== id ||
        model.name !== title ||
        !['gltf', 'glb'].includes(model.format) ||
        !/^\/models\/[\w-]+\.(glb|gltf)$/.test(model.path) ||
        !model.path.endsWith('.' + model.format)
      ) {
        throw new Error('Product identity, format, or path mismatch');
      }
      const vector = (value) =>
        Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
      if (
        !vector(model.camera.position) ||
        !vector(model.camera.target) ||
        !vector(model.rotation) ||
        !Number.isFinite(model.scale) ||
        model.scale <= 0 ||
        model.loading.strategy !== 'on-demand'
      ) {
        throw new Error('Invalid camera, rotation, scale, or loading strategy');
      }
      const file = await readFile(new URL('../public' + model.path, import.meta.url));
      entry.bytes = file.length;
      const hash = createHash('sha256').update(file).digest('hex');
      if (hashes.has(hash)) report.duplicateAssetWarnings.push([hashes.get(hash), id]);
      hashes.set(hash, id);
      const payload =
        model.format === 'gltf' ? file.toString() : Uint8Array.from(file).buffer;
      ({ scene } = await new GLTFLoader().parseAsync(payload, ''));
      const identities = [];
      scene.traverse((node) => {
        if (node.userData.productId !== undefined)
          identities.push(node.userData.productId);
      });
      if (id !== 140 && (identities.length !== 1 || identities[0] !== id))
        throw new Error('Incorrect embedded product identity');
      scene.scale.setScalar(model.scale);
      scene.rotation.set(...model.rotation);
      const bounds = new Box3().setFromObject(scene);
      entry.size = bounds.getSize(new Vector3()).toArray();
      if (
        bounds.isEmpty() ||
        !entry.size.every(Number.isFinite) ||
        Math.max(...entry.size) < 0.5 ||
        Math.max(...entry.size) > 3
      )
        throw new Error('Model bounds are outside the viewer scale');
      entry.triangles = 0;
      entry.drawCalls = 0;
      scene.traverse((node) => {
        if (!node.isMesh) return;
        entry.drawCalls++;
        entry.triangles +=
          (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3;
      });
      if (entry.triangles < 100 || entry.triangles > 60000 || entry.drawCalls > 20)
        throw new Error('Mesh complexity is outside the expected range');
      const camera = new PerspectiveCamera(42, 1, 0.1, 30);
      camera.position.fromArray(model.camera.position);
      camera.lookAt(new Vector3().fromArray(model.camera.target));
      camera.updateMatrixWorld();
      scene.traverse((node) => {
        if (!node.isMesh) return;
        const positions = node.geometry.attributes.position;
        const point = new Vector3();
        for (let index = 0; index < positions.count; index++) {
          point
            .fromBufferAttribute(positions, index)
            .applyMatrix4(node.matrixWorld)
            .project(camera);
          if (
            [point.x, point.y, point.z].some(
              (v) => !Number.isFinite(v) || Math.abs(v) > 1,
            )
          )
            throw new Error('Model extends outside initial camera');
        }
      });
      report.completedProducts++;
    } catch (error) {
      report.invalidModels.push({ id, error: error.message });
    } finally {
      if (scene) disposeModel(scene);
    }
  }
  report.pass =
    products.length === 60 &&
    new Set(products.map(({ id }) => id)).size === products.length &&
    report.completedProducts === products.length &&
    !report.duplicateAssetWarnings.length &&
    !report.unexpectedAssignments.length;
  return report;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const report = await auditModels();
  await mkdir('reports', { recursive: true });
  await writeFile('reports/3d-model-audit.json', JSON.stringify(report, null, 2) + '\n');
  console.log(
    `Model audit: ${report.completedProducts}/${report.totalProducts}`,
    report.invalidModels,
  );
  if (!report.pass) process.exitCode = 1;
}
