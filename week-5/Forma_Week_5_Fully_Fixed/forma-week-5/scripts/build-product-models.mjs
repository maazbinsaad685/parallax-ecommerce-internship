import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import {
  mergeGeometries,
  mergeVertices,
} from 'three/addons/utils/BufferGeometryUtils.js';
import { writeFile } from 'node:fs/promises';
import products from '../src/data/products.json' with { type: 'json' };

// GLTFExporter uses FileReader to assemble the final binary Blob.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};

const charcoal = 0x222329,
  steel = 0xb6bac0,
  black = 0x101116;
const white = 0xf3eee4,
  gold = 0xbd9456,
  wood = 0x784331;
const recipes = {
  11: ['bed', 0x944d30, 0xf1eeeb],
  12: ['sofa', 0x945739, 0xe2ded9],
  13: ['table', 0x7c402c, gold],
  14: ['chair', 0xc21816, steel],
  15: ['sink', charcoal, white],
  43: ['swing', 0x282729, white],
  44: ['frame', 0x29201c, gold],
  45: ['plant', 0x436436, white],
  46: ['pot', 0x4b6637, charcoal],
  47: ['lamp', 0x77634a, 0xc28c3a],
  78: ['laptop', 0x777980, 0x556eac, 1.52, 0.68],
  79: ['laptop', 0x333940, 0x345767, 1.7, 0.68],
  80: ['laptop', 0x666772, 0x237eb6, 1.5, 0.72],
  81: ['laptop', steel, 0x28586e, 1.56, 0.73],
  82: ['laptop', 0x4d4b48, 0x5b604f, 1.43, 0.72],
  99: ['echo', 0x444347, 0x49b5e1],
  100: ['buds', white, 0x343438],
  101: ['headphones', steel, 0xd4d3d1],
  102: ['charger', white, steel],
  103: ['pod', charcoal, 0x78679f],
  83: ['shirt', 0x28486f, 0x161b2e, 0.48, true],
  84: ['shirt', white, charcoal, 0.25, false],
  85: ['shirt', 0xb92529, 0x26161c, 0.42, true],
  86: ['shirt', 0x24486a, 0xa5bed4, 0.2, true],
  87: ['shirt', 0x697e73, 0x313845, 0.46, true],
  162: ['dress', 0xf1eee8, 0x315695, 0.71, 0.48],
  163: ['dress', white, charcoal, 1.16, 0.31],
  164: ['dress', 0x9f9c90, 0x69665a, 1.05, 0.33],
  165: ['dress', 0x5e8078, 0x506e68, 0.53, 0.48],
  166: ['dress', 0xcecbd1, 0x2b2931, 0.67, 0.53],
  88: ['trainer', 0xaf252b, black, 0.43, white],
  89: ['trainer', white, 0x145445, 0.3, charcoal],
  90: ['trainer', 0xf5ead0, 0x25759c, 0.23, white],
  91: ['trainer', white, 0xc54949, 0.23, 0xa62532],
  92: ['trainer', 0xf2ece5, 0x98232d, 0.26, 0xa62532],
  185: ['heel', black, 0x78492e, 0.23],
  186: ['sandal', black, charcoal, 0.32],
  187: ['heel', 0xc49c70, 0xe1c8ae, 0.25],
  188: ['flat', black, 0xc4a178],
  189: ['heel', 0xb11b33, 0xe4bb99, 0.34],
  93: ['watch', wood, white, gold],
  94: ['watch', steel, black, steel],
  95: ['watch', black, black, gold],
  96: ['watch', 0x604031, white, gold],
  97: ['watch', steel, charcoal, gold],
  98: ['watch', steel, black, gold],
  154: ['glasses', 0x573b32, 0x3d4230, 0.19, 1],
  155: ['glasses', gold, 0x454b51, 0.22, 1],
  156: ['glasses', black, 0x438a77, 0.18, 1],
  157: ['glasses', charcoal, 0xb42e37, 0.24, 2],
  158: ['glasses', 0xbfbfb7, 0xb0ada4, 0.23, 0],
  172: ['bag', 0x315c8b, steel, 0.78, 0.43],
  173: ['bag', 0x744331, gold, 0.66, 0.53],
  174: ['bag', 0x7ebbc4, steel, 0.84, 0.48],
  137: ['football', 0x814028, white],
  138: ['baseball', white, 0xaf2639],
  139: ['glove', 0x97502c, 0x4c2b20],
  141: ['rim', 0xce4b25, white],
  142: ['cricket', 0x9c1b27, 0xe5bfaf],
};

const rounded = (w, h, d, r) => {
  const x = w / 2,
    y = h / 2;
  const shape = new T.Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.quadraticCurveTo(x, -y, x, -y + r);
  shape.lineTo(x, y - r);
  shape.quadraticCurveTo(x, y, x - r, y);
  shape.lineTo(-x + r, y);
  shape.quadraticCurveTo(-x, y, -x, y - r);
  shape.lineTo(-x, -y + r);
  shape.quadraticCurveTo(-x, -y, -x + r, -y);
  return new T.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: false,
    curveSegments: 4,
  }).translate(0, 0, -d / 2);
};

function sculpt(id, [kind, base, accent, a, b]) {
  const groups = new Map();
  const transform = new T.Object3D();
  function part(geometry, color, position, scale = [1, 1, 1], rotation = [0, 0, 0]) {
    transform.position.set(...position);
    transform.scale.set(...scale);
    transform.rotation.set(...rotation);
    transform.updateMatrix();
    const baked = (geometry.index ? geometry.toNonIndexed() : geometry).applyMatrix4(
      transform.matrix,
    );
    for (const attribute of Object.keys(baked.attributes)) {
      if (!['position', 'normal'].includes(attribute)) baked.deleteAttribute(attribute);
    }
    if (!groups.has(color)) groups.set(color, []);
    groups.get(color).push(baked);
  }
  const box = (x, y, z, w, h, d, color, r = 0, rotation) =>
    part(
      r ? rounded(w, h, d, r) : new T.BoxGeometry(w, h, d),
      color,
      [x, y, z],
      undefined,
      rotation,
    );
  const egg = (x, y, z, w, h, d, color, rotation) =>
    part(new T.SphereGeometry(1, 20, 12), color, [x, y, z], [w, h, d], rotation);
  const cylinder = (x, y, z, top, bottom, h, color, rotation) =>
    part(
      new T.CylinderGeometry(top, bottom, h, 24),
      color,
      [x, y, z],
      undefined,
      rotation,
    );
  const tube = (coords, thickness, color, closed = false) =>
    part(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          coords.map((p) => new T.Vector3(...p)),
          closed,
        ),
        Math.max(8, coords.length * 2),
        thickness,
        6,
        closed,
      ),
      color,
      [0, 0, 0],
    );
  const ring = (x, y, z, r, thick, color, rotation) =>
    part(new T.TorusGeometry(r, thick, 8, 32), color, [x, y, z], undefined, rotation);
  const legs = (w, d, y, h, color) => {
    for (const x of [-w, w])
      for (const z of [-d, d]) box(x, y, z, 0.055, h, 0.055, color);
  };
  const halves = [-1, 1];
  const flat = [-Math.PI / 2, 0, 0];

  switch (kind) {
    case 'bed':
      legs(0.64, 0.9, 0.105, 0.2, base);
      box(0, 0.24, 0, 1.45, 0.24, 2, base, 0.035);
      box(0, 0.64, -0.94, 1.44, 0.66, 0.095, base, 0.065);
      box(0, 0.71, -0.88, 1.25, 0.45, 0.055, white, 0.08);
      tube(
        [
          [-0.71, 0.91, -0.9],
          [-0.46, 0.97, -0.9],
          [0, 1.04, -0.9],
          [0.46, 0.97, -0.9],
          [0.71, 0.91, -0.9],
        ],
        0.043,
        base,
      );
      box(0, 0.42, 0.04, 1.33, 0.24, 1.81, white, 0.083);
      box(0, 0.55, 0.26, 1.37, 0.12, 1.31, accent, 0.055);
      for (const side of halves) {
        box(side * 0.32, 0.584, -0.54, 0.54, 0.14, 0.37, white, 0.06, [0.17, 0, 0]);
        box(side * 0.29, 0.64, -0.39, 0.15, 0.11, 0.13, 0x927db3, 0.03, [
          0.2,
          0,
          0.14 * side,
        ]);
      }
      break;
    case 'sofa':
      legs(0.82, 0.32, 0.08, 0.15, base);
      box(0, 0.24, 0, 1.86, 0.31, 0.8, base, 0.034);
      box(0, 0.6, -0.34, 1.83, 0.62, 0.12, base, 0.04, [-0.12, 0, 0]);
      for (const i of [-1, 0, 1]) {
        box(i * 0.54, 0.414, 0.06, 0.52, 0.15, 0.58, accent, 0.055);
        box(i * 0.54, 0.65, -0.23, 0.52, 0.4, 0.14, accent, 0.06, [-0.12, 0, 0]);
      }
      for (const side of halves) {
        box(side * 0.89, 0.46, 0, 0.17, 0.47, 0.84, base, 0.042);
        box(side * 0.81, 0.52, 0.01, 0.11, 0.31, 0.68, accent, 0.033);
        box(
          side * 0.6,
          0.63,
          -0.08,
          0.24,
          0.22,
          0.085,
          side < 0 ? charcoal : white,
          0.042,
          [0.21, 0, side * 0.22],
        );
      }
      break;
    case 'table':
      for (const x of halves)
        for (const z of halves)
          tube(
            [
              [x * 0.33, 0.02, z * 0.245],
              [x * 0.26, 0.43, z * 0.25],
              [x * 0.34, 0.88, z * 0.25],
            ],
            0.035,
            base,
          );
      box(0, 0.89, 0, 0.74, 0.09, 0.55, base, 0.027);
      box(0, 0.72, 0, 0.6, 0.24, 0.49, base);
      box(0, 0.72, 0.253, 0.61, 0.22, 0.035, wood, 0.016);
      egg(0, 0.72, 0.285, 0.022, 0.021, 0.014, accent);
      for (const y of [0.17, 0.43]) box(0, y, 0, 0.53, 0.053, 0.51, base, 0.01);
      break;
    case 'chair':
      egg(0, 0.45, 0.09, 0.34, 0.083, 0.3, base);
      egg(0, 0.74, -0.15, 0.34, 0.29, 0.12, base, [0.23, 0, 0]);
      for (const x of halves)
        tube(
          [
            [x * 0.29, 0.46, 0.16],
            [x * 0.34, 0.58, 0.01],
            [x * 0.29, 0.72, -0.12],
          ],
          0.068,
          base,
        );
      cylinder(0, 0.24, 0, 0.047, 0.044, 0.35, accent);
      for (let i = 0; i < 5; i++) {
        const t = (i * Math.PI * 2) / 5,
          x = Math.sin(t),
          z = Math.cos(t);
        tube(
          [
            [0, 0.14, 0],
            [x * 0.23, 0.12, z * 0.23],
            [x * 0.39, 0.08, z * 0.39],
          ],
          0.025,
          accent,
        );
        egg(x * 0.39, 0.052, z * 0.39, 0.046, 0.04, 0.043, charcoal);
      }
      break;
    case 'sink':
      legs(0.36, 0.22, 0.16, 0.29, base);
      box(0, 0.48, 0, 0.85, 0.59, 0.54, base);
      for (const x of halves) {
        box(x * 0.205, 0.48, 0.285, 0.39, 0.49, 0.04, wood, 0.02);
        box(x * 0.075, 0.6, 0.32, 0.025, 0.12, 0.04, steel);
      }
      box(0, 0.81, 0, 0.94, 0.09, 0.62, accent, 0.035);
      ring(0, 0.865, 0.045, 0.215, 0.039, accent, flat);
      cylinder(0, 0.865, 0.045, 0.19, 0.18, 0.015, 0xb4c6cc);
      cylinder(0, 0.88, 0.045, 0.028, 0.028, 0.016, steel);
      tube(
        [
          [0, 0.83, -0.22],
          [0, 1.03, -0.22],
          [0, 1.055, -0.12],
          [0, 1.0, -0.06],
        ],
        0.025,
        steel,
      );
      box(0, 1.43, -0.27, 0.66, 0.64, 0.045, base, 0.06);
      box(0, 1.43, -0.242, 0.58, 0.56, 0.018, 0x9cbdcd, 0.045);
      break;
    case 'swing': {
      tube(
        [
          [-0.25, 0.04, 0.35],
          [-0.48, 0.045, 0.0],
          [-0.37, 0.045, -0.36],
          [0, 0.05, -0.48],
          [0.37, 0.045, -0.36],
          [0.48, 0.045, 0],
          [0.25, 0.04, 0.35],
        ],
        0.027,
        steel,
      );
      tube(
        [
          [0, 0.06, -0.46],
          [0, 0.9, -0.57],
          [0, 1.48, -0.45],
          [0, 1.65, -0.21],
          [0, 1.67, 0],
        ],
        0.026,
        steel,
      );
      tube(
        [
          [0, 1.65, 0],
          [0, 1.52, 0],
          [0, 1.43, 0],
        ],
        0.014,
        steel,
      );
      const arch = (u, v) => [
        Math.sin(u) * 0.51 * Math.sin(v),
        0.83 + 0.61 * Math.cos(v),
        -0.47 * Math.cos(u) * Math.sin(v),
      ];
      for (let i = -8; i <= 8; i++)
        tube(
          Array.from({ length: 17 }, (_, j) =>
            arch((i * Math.PI) / 16, 0.1 + (j * (Math.PI - 0.2)) / 16),
          ),
          0.012,
          base,
        );
      for (let j = 2; j < 16; j++)
        tube(
          Array.from({ length: 14 }, (_, i) =>
            arch(-Math.PI / 2 + (i * Math.PI) / 13, (j * Math.PI) / 17),
          ),
          0.008,
          base,
        );
      tube(
        Array.from({ length: 28 }, (_, i) => [
          0.51 * Math.sin((i * Math.PI * 2) / 28),
          0.83 + 0.61 * Math.cos((i * Math.PI * 2) / 28),
          0,
        ]),
        0.031,
        base,
        true,
      );
      egg(0, 0.47, -0.08, 0.39, 0.21, 0.28, accent, [0.47, 0, 0]);
      for (const side of halves)
        egg(side * 0.21, 0.65, -0.22, 0.17, 0.24, 0.12, accent, [0.4, 0, -0.29 * side]);
      break;
    }
    case 'frame': {
      const oval = (x, y, z, w, h, d, color, rotation) =>
        part(new T.SphereGeometry(1, 8, 4), color, [x, y, z], [w, h, d], rotation);
      const matte = 0xd7c6a4;
      const moss = 0x777043;
      const amber = 0xb86e3e;
      const picture = 0x534239;
      const layouts = [
        [-0.46, 0.78, 0.18, 0.23],
        [-0.22, 0.99, 0.19, 0.23],
        [0.03, 0.97, 0.21, 0.16],
        [0.38, 1.06, 0.32, 0.26],
        [-0.21, 0.68, 0.27, 0.28],
        [0.22, 0.77, 0.57, 0.22],
        [0.59, 0.81, 0.15, 0.22],
        [-0.17, 0.4, 0.21, 0.15],
        [0.24, 0.46, 0.47, 0.24],
      ];
      for (const [x, y, w, h] of layouts) {
        box(x, y, 0, w, h, 0.047, base, 0.006);
        box(x, y, 0.027, w - 0.037, h - 0.035, 0.009, matte);
        box(x, y, 0.033, w * 0.67, h * 0.63, 0.007, picture);
        if (w > 0.5) {
          for (let i = 0; i < 6; i++)
            box(
              x + 0.034 * i - 0.085,
              y + 0.013 * Math.sin(i),
              0.041,
              0.039,
              0.007,
              0.006,
              matte,
              0.003,
              [0, 0, 0.27],
            );
        } else {
          for (let i = 0; i < (w > 0.41 ? 7 : 3); i++) {
            const offset = w * (0.075 + i * (w > 0.41 ? 0.078 : 0.18) - 0.28);
            oval(
              x + offset,
              y + Math.cos(i * 4) * h * 0.13,
              0.041,
              w * 0.055,
              h * 0.1,
              0.004,
              i % 2 ? moss : amber,
              [0, 0, Math.sin(i) * 0.63],
            );
          }
        }
      }
      tube(
        [
          [0.04, -0.16, 0],
          [0.04, 0.018, 0],
          [0.015, 0.16, 0],
        ],
        0.045,
        base,
      );
      for (const [x, y, side] of [
        [0.02, 0.105, -1],
        [0.03, 0.1, 1],
        [-0.38, 0.98, -1],
        [0.52, 0.52, 1],
        [-0.42, 0.56, -1],
        [0.02, 1.13, 1],
      ]) {
        const reach = side < 0 ? -0.23 : 0.24;
        tube(
          [
            [x, y, 0],
            [x + reach * 0.47, y + 0.095, 0],
            [x + reach, y + 0.137, 0],
          ],
          0.017,
          base,
        );
        for (let i = 1; i <= 3; i++) {
          const xx = x + (reach * i) / 3,
            yy = y + (0.12 * i) / 3;
          oval(xx, yy + 0.042, 0, 0.044, 0.019, 0.01, base, [0, 0, side * 0.56]);
          oval(xx, yy - 0.015, 0, 0.038, 0.018, 0.01, base, [0, 0, -side * 0.79]);
        }
      }
      break;
    }
    case 'plant':
    case 'pot': {
      const floor = kind === 'plant' ? 0.56 : 0;
      const plantColor = base;
      const potColor = kind === 'plant' ? charcoal : accent;
      if (floor) {
        legs(0.23, 0.23, 0.29, 0.59, charcoal);
        for (const y of [0.035, 0.55])
          for (const sign of halves) {
            box(0, y, sign * 0.23, 0.48, 0.037, 0.036, charcoal);
            box(sign * 0.23, y, 0, 0.036, 0.037, 0.48, charcoal);
          }
      }
      const bowl = [
        new T.Vector2(0.07, 0),
        new T.Vector2(0.18, 0.025),
        new T.Vector2(0.235, 0.1),
        new T.Vector2(0.26, 0.2),
        new T.Vector2(0.265, 0.32),
        new T.Vector2(0.235, 0.32),
        new T.Vector2(0.23, 0.19),
      ];
      part(new T.LatheGeometry(bowl, 32), potColor, [0, floor, 0]);
      cylinder(0, floor + 0.3, 0, 0.235, 0.235, 0.027, 0x533a2b);
      for (let i = 0; i < 24; i++) {
        const t = i * 2.4,
          reach = 0.15 + (i % 5) * 0.031;
        const x = Math.sin(t) * reach,
          z = Math.cos(t) * reach;
        const y = floor + 0.39 + (i % 6) * (floor ? 0.067 : 0.035);
        tube(
          [
            [0, floor + 0.3, 0],
            [x * 0.42, y - 0.08, z * 0.42],
            [x, y, z],
          ],
          0.007,
          plantColor,
        );
        egg(
          x,
          y,
          z,
          0.047 + (i % 3) * 0.009,
          floor ? 0.105 : 0.079,
          0.016,
          i % 2 ? plantColor : 0x526b42,
          [0.7, t, -Math.sin(t) * 0.7],
        );
      }
      break;
    }
    case 'lamp':
      cylinder(0, 0.04, 0, 0.26, 0.29, 0.08, base);
      cylinder(0, 0.4, 0, 0.035, 0.045, 0.7, base);
      ring(0, 0.52, 0, 0.047, 0.015, base, flat);
      part(new T.CylinderGeometry(0.19, 0.36, 0.39, 32, 1, true), accent, [0, 0.84, 0]);
      ring(0, 0.645, 0, 0.355, 0.011, accent, flat);
      egg(0, 0.73, 0, 0.075, 0.087, 0.075, 0xffe8ad);
      break;
    case 'laptop': {
      box(0, 0.058, 0.15, a, 0.085, 0.86, base, 0.035);
      box(0, 0.105, 0.1, a - 0.13, 0.009, 0.62, charcoal, 0.004);
      for (let row = 0; row < (id === 79 ? 3 : 5); row++)
        for (let col = 0; col < 13; col++)
          box(
            ((col - 6) * (a - 0.2)) / 13,
            0.116,
            -0.086 + row * 0.064,
            (a - 0.27) / 13,
            0.013,
            0.048,
            black,
          );
      box(
        id === 79 ? 0.49 : 0,
        0.113,
        0.39,
        id === 79 ? 0.22 : 0.42,
        0.008,
        0.19,
        base,
        0.003,
      );
      if (id === 79) box(0, 0.121, -0.147, a - 0.19, 0.01, 0.15, accent, 0.004);
      const z = -0.29 - a * 0.04;
      box(0, 0.124, -0.248, a - 0.11, 0.11, 0.12, base, 0.015);
      box(0, 0.115, 0.25, 0.34, 0.011, 0.042, black, 0.003);
      box(0, 0.14 + 0.5 * b, z, a, b, 0.062, base, 0.04, [-0.24, 0, 0]);
      box(
        0,
        0.14 + 0.5 * b,
        z + 0.034,
        a - 0.077,
        b - 0.06,
        0.009,
        black,
        0.028,
        [-0.24, 0, 0],
      );
      box(
        0,
        0.14 + 0.5 * b,
        z + 0.043,
        a - 0.113,
        b - 0.088,
        0.007,
        accent,
        0.022,
        [-0.24, 0, 0],
      );
      for (const x of halves)
        box(x * (a / 2 - 0.004), 0.058, 0.16, 0.012, 0.025, 0.11, black);
      break;
    }
    case 'echo':
      cylinder(0, 0.52, 0, 0.27, 0.27, 1.02, base);
      for (let i = 0; i < 32; i++) {
        const t = (i * Math.PI) / 16;
        cylinder(
          Math.sin(t) * 0.267,
          0.51,
          Math.cos(t) * 0.267,
          0.005,
          0.005,
          0.93,
          0x38383c,
        );
      }
      ring(0, 1.026, 0, 0.251, 0.012, accent, flat);
      for (const x of halves)
        for (const z of halves)
          cylinder(x * 0.08, 1.035, z * 0.08, 0.02, 0.02, 0.012, charcoal);
      break;
    case 'buds':
      box(0, 0.3, -0.09, 0.58, 0.54, 0.24, base, 0.14);
      box(0, 0.47, -0.17, 0.58, 0.19, 0.03, accent, 0.055);
      for (const x of halves) {
        egg(x * 0.13, 0.51, -0.07, 0.073, 0.074, 0.064, base);
        egg(x * 0.11, 0.38, 0.006, 0.041, 0.133, 0.041, base, [0, 0, x * 0.18]);
        egg(x * 0.16, 0.53, -0.022, 0.023, 0.019, 0.012, accent);
      }
      break;
    case 'headphones':
      tube(
        [
          [-0.43, 0.38, 0],
          [-0.46, 0.76, 0],
          [-0.31, 1.06, 0],
          [0, 1.14, 0],
          [0.31, 1.06, 0],
          [0.46, 0.76, 0],
          [0.43, 0.38, 0],
        ],
        0.041,
        base,
      );
      tube(
        [
          [-0.36, 0.93, 0],
          [-0.25, 1.08, 0],
          [0, 1.12, 0],
          [0.25, 1.08, 0],
          [0.36, 0.93, 0],
        ],
        0.055,
        accent,
      );
      for (const x of halves) {
        egg(x * 0.44, 0.37, 0, 0.106, 0.25, 0.19, base, [0, 0, x * 0.12]);
        egg(x * 0.365, 0.37, 0, 0.076, 0.22, 0.16, accent, [0, 0, x * 0.12]);
      }
      break;
    case 'charger':
      box(0, 0.055, 0, 1.2, 0.7, 0.075, base, 0.24, flat);
      tube(
        [
          [0, 0.054, -0.35],
          [0, 0.049, -0.57],
          [0.17, 0.027, -0.69],
          [0.37, 0.022, -0.61],
          [0.51, 0.022, -0.66],
        ],
        0.013,
        base,
      );
      box(0.53, 0.023, -0.68, 0.08, 0.036, 0.067, accent, 0.01);
      break;
    case 'pod':
      egg(0, 0.35, 0, 0.36, 0.36, 0.36, base);
      cylinder(0, 0.66, 0, 0.165, 0.175, 0.035, charcoal);
      cylinder(0, 0.681, 0, 0.12, 0.14, 0.012, accent);
      cylinder(0, 0.025, 0, 0.16, 0.17, 0.035, base);
      break;
    case 'shirt': {
      box(0, 0.6, 0, 0.65, 0.91, 0.18, base, 0.06);
      for (const x of halves) {
        box(
          x * (0.35 + a * 0.28),
          0.88 - a * 0.27,
          0,
          0.22,
          a + 0.13,
          0.18,
          base,
          0.044,
          [0, 0, x * 0.53],
        );
        box(x * 0.1, 1.015, 0.106, 0.15, 0.13, 0.023, accent, 0.013, [0, 0, x * 0.41]);
      }
      if (b) {
        box(0, 0.59, 0.098, 0.036, 0.78, 0.011, accent);
        for (let i = 0; i < 5; i++) {
          box(0, 0.26 + i * 0.144, 0.094, 0.57, 0.018, 0.008, accent);
          box((i - 2) * 0.117, 0.55, 0.096, 0.016, 0.72, 0.008, accent);
          cylinder(0, 0.34 + i * 0.128, 0.111, 0.013, 0.013, 0.008, white, [
            Math.PI / 2,
            0,
            0,
          ]);
        }
      } else {
        for (let i = 0; i < 3; i++)
          box(
            -0.15 + i * 0.06,
            0.83 + i * 0.025,
            0.098,
            0.07,
            0.013,
            0.009,
            accent,
            0.004,
            [0, 0, 0.35],
          );
      }
      break;
    }
    case 'dress': {
      const loose = id === 163 || id === 164;
      const layers = 24,
        columns = 64;
      const pieces = new Map();
      const surface = (row, col) => {
        const t = row / layers,
          angle = (col / columns) * 2 * Math.PI;
        const seam = 0.71;
        const skirt = t < seam;
        const radius = skirt
          ? 0.16 + (b - 0.16) * (1 - t / seam) ** 1.23
          : 0.16 + 0.08 * Math.sin(((t - seam) / (1 - seam)) * 1.83);
        const pleats = skirt
          ? (1 - t / seam) * 0.037 * Math.cos(angle * (loose ? 6 : 12))
          : 0;
        const shoulder =
          t > 0.91 && id !== 165 ? 0.09 * Math.abs(Math.cos(angle)) ** 3 : 0;
        return [
          (radius + pleats) * Math.cos(angle),
          0.04 + t * (a + 0.34) + shoulder,
          (radius * 0.53 + pleats) * Math.sin(angle),
        ];
      };
      const normals = Array.from({ length: layers + 1 }, (_, row) =>
        Array.from({ length: columns }, (_, col) => {
          const vertical = new T.Vector3()
            .fromArray(surface(Math.min(layers, row + 1), col))
            .sub(new T.Vector3().fromArray(surface(Math.max(0, row - 1), col)));
          const horizontal = new T.Vector3()
            .fromArray(surface(row, col + 1))
            .sub(new T.Vector3().fromArray(surface(row, col - 1)));
          return vertical.cross(horizontal).normalize().toArray();
        }),
      );
      for (let row = 0; row < layers; row++)
        for (let col = 0; col < columns; col++) {
          let color = base;
          const band = row === 16 || row === 17;
          if (
            id === 162 &&
            (((row + (Math.floor(col / 8) % 2) * 3) % 7) - 3) ** 2 +
              ((col % 8) - 4) ** 2 <
              4
          )
            color = accent;
          if (
            id === 163 &&
            (col % 13 === Math.floor(3 + 2.9 * Math.sin(row * 0.65)) ||
              (row + col) % 13 < 2)
          )
            color = accent;
          if (id === 166 && (row % 6 < 2 || col % 8 < 3))
            color = row % 6 < 2 && col % 8 < 3 ? accent : 0x79767d;
          if (band && !loose) color = accent;
          if (!pieces.has(color)) pieces.set(color, { positions: [], normals: [] });
          const piece = pieces.get(color);
          for (const [r, c] of [
            [row, col],
            [row + 1, col],
            [row + 1, col + 1],
            [row, col],
            [row + 1, col + 1],
            [row, col + 1],
          ]) {
            piece.positions.push(...surface(r, c));
            piece.normals.push(...normals[r][c % columns]);
          }
        }
      for (const [color, piece] of pieces) {
        const mesh = new T.BufferGeometry();
        mesh.setAttribute('position', new T.Float32BufferAttribute(piece.positions, 3));
        mesh.setAttribute('normal', new T.Float32BufferAttribute(piece.normals, 3));
        part(mesh, color, [0, 0, 0]);
      }
      const waist = 0.04 + 0.71 * (a + 0.34);
      if (id === 164)
        for (let j = 8; j < 23; j += 2) {
          const p = surface(j, 16);
          egg(p[0], p[1], p[2] + 0.006, 0.012, 0.012, 0.006, accent);
        }
      if ([165, 166].includes(id)) {
        for (const side of halves) {
          egg(side * 0.056, waist + 0.012, 0.097, 0.067, 0.037, 0.021, accent, [
            0,
            0,
            side * 0.32,
          ]);
          tube(
            [
              [0, waist, 0.1],
              [side * 0.065, waist - 0.07, 0.108],
              [side * 0.079, waist - 0.18, 0.13],
            ],
            0.023,
            accent,
          );
        }
      }
      break;
    }
    case 'trainer': {
      box(0, 0.1, 0, 1.05, 0.41, 0.11, b, 0.14, flat);
      egg(0.13, 0.19, 0, 0.42, 0.14, 0.198, base);
      egg(-0.27, 0.22, 0, 0.25, a, 0.19, base, [0, 0, -0.06]);
      egg(-0.27, a + 0.107, 0, 0.143, 0.017, 0.12, charcoal);
      for (const z of halves) {
        tube(
          [
            [-0.41, 0.2, z * 0.156],
            [-0.18, 0.21, z * 0.197],
            [0.02, 0.28, z * 0.19],
            [0.27, 0.3, z * 0.158],
          ],
          0.021,
          accent,
        );
      }
      for (let i = 0; i < 5; i++)
        tube(
          [
            [-0.16 + i * 0.066, 0.31 - i * 0.012, -0.105],
            [-0.17 + i * 0.066, 0.352 - i * 0.012, 0],
            [-0.18 + i * 0.066, 0.31 - i * 0.012, 0.105],
          ],
          0.012,
          white,
        );
      if (id === 89)
        for (const x of [-0.36, -0.14, 0.12, 0.33])
          for (const z of halves)
            cylinder(x, 0.029, z * 0.125, 0.032, 0.016, 0.065, accent);
      break;
    }
    case 'flat':
    case 'sandal':
    case 'heel': {
      const rise = a ?? 0.1;
      const profile = [
        [-0.47, 0.08],
        [-0.45, 0.14],
        [-0.3, 0.17],
        [0.1, 0.19],
        [0.31, 0.14],
        [0.53, 0],
        [0.31, -0.14],
        [0.1, -0.19],
        [-0.3, -0.17],
        [-0.45, -0.14],
        [-0.47, -0.08],
      ];
      const sole = profile.map(([x, z]) => [
        x,
        0.075 + Math.max(0, -x + 0.05) * rise * 1.75,
        z,
      ]);
      const rim = sole.map(([x, y, z]) => [
        x,
        y + (kind === 'sandal' ? 0.028 : 0.09) + Math.max(0, -x - 0.22) * 0.2,
        z,
      ]);
      function surface(rings, color) {
        const vertices = [];
        for (let j = 1; j < rings.length; j++)
          for (let i = 0; i < profile.length; i++) {
            const k = (i + 1) % profile.length;
            vertices.push(
              ...rings[j - 1][i],
              ...rings[j][i],
              ...rings[j][k],
              ...rings[j - 1][i],
              ...rings[j][k],
              ...rings[j - 1][k],
            );
          }
        const shell = new T.BufferGeometry();
        shell.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
        shell.computeVertexNormals();
        part(shell, color, [0, 0, 0]);
      }
      const inside = sole.map(([x, y, z]) => [x * 0.96, y + 0.013, z * 0.91]);
      const footbed = inside.map(([x, y]) => [x, y, 0]);
      surface([sole, rim], base);
      surface([rim, inside, footbed], accent);
      cylinder(
        -0.41,
        rise * 0.5,
        0,
        0.056,
        kind === 'flat' ? 0.07 : 0.028,
        rise,
        base,
        [0, 0, -0.14],
      );
      if (kind === 'sandal') {
        for (const x of [-0.25, 0.24]) {
          const y = 0.09 + Math.max(0, -x + 0.05) * rise * 1.75;
          box(x, y + 0.09, 0, 0.27, 0.045, 0.38, base, 0.017, [0, 0, -0.19]);
          for (const z of halves)
            box(x, y + 0.052, z * 0.167, 0.27, 0.1, 0.048, base, 0.019);
        }
      } else egg(0.288, 0.139, 0, 0.237, 0.083, 0.151, base);
      break;
    }
    case 'watch': {
      const face = [Math.PI / 2, 0, 0];
      for (const side of halves) {
        box(0, side * 0.49, -0.025, 0.26, 0.54, 0.073, base, 0.06);
        for (let i = 0; i < 5; i++)
          box(
            0,
            side * (0.26 + i * 0.095),
            0.014,
            0.22,
            0.016,
            0.013,
            id >= 97 ? gold : id === 94 ? steel : wood,
            0.004,
          );
      }
      cylinder(0, 0, 0, 0.285, 0.285, 0.13, a, face);
      cylinder(0, 0, 0.071, 0.248, 0.248, 0.014, accent, face);
      ring(0, 0, 0.083, 0.257, 0.025, id === 98 ? black : a);
      for (let i = 0; i < 12; i++) {
        const t = (i * Math.PI) / 6;
        box(
          Math.sin(t) * 0.205,
          Math.cos(t) * 0.205,
          0.089,
          0.015,
          i % 3 ? 0.028 : 0.046,
          0.009,
          accent === black ? white : charcoal,
          0.003,
          [0, 0, -t],
        );
      }
      box(-0.048, 0.036, 0.102, 0.125, 0.013, 0.008, a, 0.003, [0, 0, -0.62]);
      box(0.04, 0.064, 0.103, 0.015, 0.155, 0.009, a, 0.003, [0, 0, -0.52]);
      cylinder(0.305, 0, 0, 0.038, 0.038, 0.052, a, [0, 0, Math.PI / 2]);
      if (id === 94 || id === 96)
        cylinder(
          0,
          -0.11,
          0.091,
          0.055,
          0.055,
          0.008,
          id === 96 ? 0x293b65 : steel,
          face,
        );
      if (id === 95 || id === 97 || id === 98)
        box(0.147, 0, 0.09, 0.065, 0.046, 0.009, white, 0.005);
      break;
    }
    case 'glasses': {
      for (const side of halves) {
        const x = side * 0.3;
        const points =
          b === 0
            ? [
                [-0.258, 0.142],
                [0.253, 0.142],
                [0.23, -0.075],
                [0.15, -0.16],
                [-0.14, -0.16],
                [-0.22, -0.088],
              ]
            : b === 1
              ? [
                  [-0.254, 0.07],
                  [-0.16, -a],
                  [0.026, -a],
                  [0.2, -0.08],
                  [0.25, 0.08],
                  [0.12, 0.129],
                  [-0.15, 0.13],
                ]
              : [
                  [-0.26, 0.13],
                  [0.26, 0.13],
                  [0.22, 0.015],
                  [0.16, 0.015],
                  [0.16, -0.065],
                  [0.1, -0.065],
                  [0.1, -0.115],
                  [-0.16, -0.115],
                  [-0.16, -0.065],
                  [-0.22, -0.065],
                ];
        const outline = points.map(([u, v]) => new T.Vector3(side * u, v, 0));
        const curve = new T.CatmullRomCurve3(outline, true, 'centripetal');
        const contour = b === 2 ? outline : curve.getPoints(40).slice(0, -1);
        const shape = new T.Shape(contour.map(({ x, y }) => new T.Vector2(x, y)));
        part(
          new T.ExtrudeGeometry(shape, { depth: 0.015, bevelEnabled: false }),
          accent,
          [x, 0.32, 0.18],
        );
        if (b === 2) {
          for (let i = 0; i < outline.length; i++) {
            const from = outline[i],
              to = outline[(i + 1) % outline.length];
            box(
              x + (from.x + to.x) / 2,
              0.32 + (from.y + to.y) / 2,
              0.199,
              from.distanceTo(to) + 0.01,
              0.026,
              0.029,
              base,
              0,
              [0, 0, Math.atan2(to.y - from.y, to.x - from.x)],
            );
          }
          for (let i = 0; i < 3; i++)
            box(
              x - 0.1 + i * 0.037,
              0.355 - i * 0.026,
              0.197,
              0.024,
              0.026,
              0.011,
              white,
            );
        } else {
          part(new T.TubeGeometry(curve, 40, id === 155 ? 0.013 : 0.019, 6, true), base, [
            x,
            0.32,
            0.191,
          ]);
        }
        tube(
          [
            [side * 0.53, 0.41, 0.18],
            [side * 0.59, 0.41, 0.03],
            [side * 0.59, 0.39, -0.4],
            [side * 0.54, 0.33, -0.52],
          ],
          0.022,
          base,
        );
      }
      tube(
        [
          [-0.065, 0.4, 0.2],
          [0, 0.43, 0.205],
          [0.065, 0.4, 0.2],
        ],
        0.025,
        base,
      );
      if (id === 155) box(0, 0.47, 0.194, 0.24, 0.014, 0.022, base);
      break;
    }
    case 'bag':
      box(0, b * 0.52, 0, a, b, 0.29, base, 0.1);
      box(0, b * 0.8, 0.159, a * 0.92, 0.15, 0.031, base, 0.047);
      for (const z of halves) {
        tube(
          [
            [-a * 0.29, b * 0.78, z * 0.12],
            [-a * 0.26, b + 0.15, z * 0.13],
            [0, b + 0.24, z * 0.13],
            [a * 0.26, b + 0.15, z * 0.13],
            [a * 0.29, b * 0.78, z * 0.12],
          ],
          0.027,
          base,
        );
        for (const x of halves)
          ring(x * a * 0.29, b * 0.84, z * 0.156, 0.037, 0.008, accent);
      }
      box(0, b * 0.73, 0.183, 0.1, 0.056, 0.015, accent, 0.012);
      if (id === 173) box(0, b * 0.43, 0.156, a * 0.58, 0.16, 0.029, wood, 0.039);
      break;
    case 'football':
      egg(0, 0, 0, 0.62, 0.335, 0.335, base);
      for (const side of halves) {
        const band = 0.335 * Math.sqrt(1 - (0.43 / 0.62) ** 2);
        ring(side * 0.43, 0, 0, band, 0.019, accent, [0, Math.PI / 2, 0]);
      }
      tube(
        [
          [-0.2, 0.316, 0],
          [0, 0.339, 0],
          [0.2, 0.316, 0],
        ],
        0.012,
        accent,
      );
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.054,
          y = 0.337 * Math.sqrt(1 - (x / 0.62) ** 2);
        tube(
          [
            [x, y - 0.007, -0.04],
            [x, y + 0.004, 0],
            [x, y - 0.007, 0.04],
          ],
          0.014,
          accent,
        );
      }
      break;
    case 'baseball':
    case 'cricket': {
      egg(0, 0, 0, 0.43, 0.43, 0.43, base);
      const seam = (t, offset = 0) => {
        const lat = kind === 'baseball' ? 0.43 * Math.sin(2 * t) : 0;
        return [
          Math.sin(lat + offset) * 0.433,
          Math.cos(lat + offset) * Math.sin(t) * 0.433,
          Math.cos(lat + offset) * Math.cos(t) * 0.433,
        ];
      };
      const count = 48;
      tube(
        Array.from({ length: count }, (_, i) => seam((i * 2 * Math.PI) / count)),
        0.006,
        accent,
        true,
      );
      for (let i = 0; i < count; i++) {
        const t = (i * 2 * Math.PI) / count;
        tube([seam(t, -0.046), seam(t + 0.025), seam(t + 0.05, 0.046)], 0.007, accent);
      }
      break;
    }
    case 'glove':
      egg(-0.06, 0.34, 0, 0.3, 0.31, 0.12, base, [0, 0, -0.2]);
      egg(-0.24, 0.47, 0.05, 0.115, 0.25, 0.09, base, [0, 0, -0.52]);
      for (let i = 0; i < 4; i++) {
        const x = -0.12 + i * 0.114,
          y = 0.66 + Math.sin((i + 1) * 0.7) * 0.13;
        egg(x, y, 0, 0.086, 0.23 - i * 0.012, 0.085, base, [0, 0, -0.25 + i * 0.13]);
        tube(
          [
            [x - 0.04, y - 0.14, 0.08],
            [x - 0.049, y + 0.045, 0.085],
            [x, y + 0.17, 0.065],
            [x + 0.048, y + 0.02, 0.071],
          ],
          0.009,
          accent,
        );
      }
      for (let i = 0; i < 4; i++)
        tube(
          [
            [-0.22, 0.47 + i * 0.037, 0.105],
            [-0.12, 0.49 + i * 0.036, 0.116],
            [0.025, 0.47 + i * 0.036, 0.102],
          ],
          0.014,
          accent,
        );
      break;
    case 'rim':
      ring(0, 0.69, 0.16, 0.43, 0.027, base, flat);
      box(0, 0.73, -0.322, 0.25, 0.18, 0.09, base, 0.024);
      for (let i = 0; i < 12; i++) {
        const t = (i * Math.PI) / 6;
        for (const s of halves)
          tube(
            [
              [0.42 * Math.sin(t), 0.675, 0.16 + 0.42 * Math.cos(t)],
              [0.32 * Math.sin(t + s * 0.18), 0.48, 0.16 + 0.32 * Math.cos(t + s * 0.18)],
              [0.24 * Math.sin(t + s * 0.39), 0.28, 0.16 + 0.24 * Math.cos(t + s * 0.39)],
            ],
            0.007,
            accent,
          );
      }
      ring(0, 0.28, 0.16, 0.24, 0.01, accent, flat);
      break;
    default:
      throw new Error(`Missing recipe for ${id}`);
  }
  const scene = new T.Group();
  for (const [color, geometries] of groups) {
    const geometry = mergeGeometries(geometries);
    const material = new T.MeshStandardMaterial({
      color,
      roughness: color === steel || color === gold ? 0.38 : 0.78,
      metalness: color === steel || color === gold ? 0.47 : 0,
      side: ['lamp', 'dress', 'flat', 'heel', 'sandal'].includes(kind)
        ? T.DoubleSide
        : T.FrontSide,
    });
    scene.add(new T.Mesh(mergeVertices(geometry), material));
  }
  const bounds = new T.Box3().setFromObject(scene);
  const center = bounds.getCenter(new T.Vector3());
  const size = bounds.getSize(new T.Vector3());
  const scale = 2 / Math.max(size.x, size.y, size.z);
  for (const mesh of scene.children) {
    mesh.geometry.translate(-center.x, -center.y, -center.z).scale(scale, scale, scale);
  }
  return scene;
}

const registry = {};
for (const product of products) {
  const original = product.id === 140;
  const recipe = recipes[product.id];
  const path = original ? '/models/basketball.gltf' : `/models/${product.id}.glb`;
  if (!original) {
    const model = sculpt(product.id, recipe);
    model.name = product.title;
    model.userData = { productId: product.id, source: 'Forma procedural approximation' };
    const binary = await new GLTFExporter().parseAsync(model, { binary: true });
    await writeFile(new URL('../public' + path, import.meta.url), Buffer.from(binary));
  }
  const front = [
    'dresser',
    'dress',
    'shirt',
    'watch',
    'frame',
    'glasses',
    'laptop',
  ].includes(recipe?.[0]);
  registry[product.id] = {
    id: product.id,
    name: product.title,
    path,
    format: original ? 'gltf' : 'glb',
    camera: {
      position: original
        ? [2.58, 1.78, 3.77]
        : front
          ? [1.17, 1.03, 3.77]
          : [2.05, 1.48, 3.38],
      target: [0, 0, 0],
    },
    scale: 1,
    rotation: [0, 0, 0],
    loading: { strategy: 'on-demand', draco: false, ktx2: false },
    source: original
      ? 'scripts/build-basketball.py (existing Forma asset)'
      : 'scripts/build-product-models.mjs (original Forma approximation)',
    license: 'ISC (Forma project)',
  };
}
await writeFile(
  new URL('../src/data/productModels.json', import.meta.url),
  JSON.stringify(registry, null, 2) + '\n',
);
