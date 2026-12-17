import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { LoadingManager } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { moveView } from './viewerControls';
import { disposeModel } from './modelResources';

function ViewerEvents({ onError, measure }) {
  const { gl } = useThree();
  useFrame(({ camera }) => {
    if (measure) {
      window.dispatchEvent(
        new window.CustomEvent('forma:viewer-frame', {
          detail: { time: window.performance.now(), position: camera.position.toArray() },
        }),
      );
    }
  });
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event) => {
      event.preventDefault();
      onError('3D rendering stopped. Retry 3D View or continue using product images.');
    };
    canvas.addEventListener('webglcontextlost', lost);
    return () => canvas.removeEventListener('webglcontextlost', lost);
  }, [gl, onError]);
  return null;
}

export function CanvasFallback() {
  return <p>Canvas is unavailable. Use the Images option to view this product.</p>;
}

export default function Product3DViewer({ product, assignment, onError }) {
  const controls = useRef(null);
  const [model, setModel] = useState(null);
  const [ready, setReady] = useState(false);
  const frameReady = useCallback(() => setReady(true), []);
  const measure = new URLSearchParams(window.location.search).has('measureViewer');
  const move = (key) => moveView(controls.current, key, assignment.camera.position);
  useEffect(() => {
    const abort = new AbortController();
    let resource;
    async function load() {
      const url =
        import.meta.env.DEV &&
        new URLSearchParams(window.location.search).has('modelError')
          ? '/models/missing.gltf'
          : assignment.path;
      try {
        const response = await fetch(url, { signal: abort.signal });
        if (!response.ok) throw new Error('Model request failed');
        const bytes = await response.arrayBuffer();
        const manager = new LoadingManager();
        const loader = new GLTFLoader(manager);
        let textureFailed = false;
        manager.onError = () => {
          textureFailed = true;
        };
        const { scene } = await loader.parseAsync(bytes, new URL('.', response.url).href);
        resource = scene;
        if (abort.signal.aborted) {
          disposeModel(scene);
          resource = null;
          return;
        }
        if (textureFailed) throw new Error('A model texture failed to load');
        setModel(scene);
      } catch {
        if (!abort.signal.aborted)
          onError('3D could not load. Product images are available below.');
      }
    }
    window.queueMicrotask(() => {
      if (!abort.signal.aborted) load();
    });
    return () => {
      abort.abort();
      if (resource) disposeModel(resource);
    };
  }, [assignment, onError]);

  return (
    <div className="model-view">
      <div
        className="model-stage"
        tabIndex={0}
        role="group"
        aria-label={`Interactive 3D view of ${product.title}`}
        aria-describedby="model-instructions"
        data-model-ready={ready}
        data-model-id={assignment.id}
        onKeyDown={(event) => {
          if (
            ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-'].includes(
              event.key,
            )
          ) {
            event.preventDefault();
            move(event.key);
          }
        }}
      >
        {model && (
          <Canvas
            frameloop="demand"
            dpr={[1, 1.5]}
            camera={{ position: assignment.camera.position, fov: 42, near: 0.1, far: 30 }}
            fallback={<CanvasFallback />}
          >
            <ambientLight intensity={1.25} />
            <directionalLight position={[3, 5, 4]} intensity={2.6} />
            <directionalLight position={[-4, 1, -3]} intensity={1.1} />
            <primitive
              object={model}
              dispose={null}
              scale={assignment.scale}
              rotation={assignment.rotation}
            />
            <OrbitControls
              ref={controls}
              target={assignment.camera.target}
              enablePan={false}
              enableDamping={false}
              minDistance={2.5}
              maxDistance={7}
              minPolarAngle={0.2}
              maxPolarAngle={Math.PI - 0.2}
            />
            <ViewerEvents onError={onError} measure={measure} />
            <FirstFrame onReady={frameReady} />
          </Canvas>
        )}
        {!ready && (
          <p className="model-loading" role="status">
            Loading model…
          </p>
        )}
      </div>
      <div className="media-controls">
        <button disabled={!ready} onClick={() => move('+')}>
          Zoom in
        </button>
        <button disabled={!ready} onClick={() => move('-')}>
          Zoom out
        </button>
        <button disabled={!ready} onClick={() => move('reset')}>
          Reset view
        </button>
      </div>
      <p id="model-instructions">
        Drag or use the arrow keys to rotate. Pinch, scroll, or use + and − to zoom.
      </p>
    </div>
  );
}

function FirstFrame({ onReady }) {
  const complete = useRef(false);
  useFrame(() => {
    if (complete.current) return;
    complete.current = true;
    onReady();
  });
  return null;
}
