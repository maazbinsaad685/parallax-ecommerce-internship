import { lazy, Suspense, useState } from 'react';
import ProductGallery from '../ProductGallery';
import MediaBoundary from './MediaBoundary';
import { supportsWebGL } from './mediaSupport';
import registry from '../../data/productModels.json';

const Product3DViewer = lazy(() => import('./Product3DViewer'));
export default function ProductMedia({ product }) {
  const assignment = registry[product.id];
  const [mode, setMode] = useState('images');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const showViewer = mode === '3d' && !error && assignment;
  const fallback = (
    <div>
      <p role="status">3D could not load. Product images are available below.</p>
      <ProductGallery product={product} />
    </div>
  );

  return (
    <section className="product-media" aria-label={`${product.title} media`}>
      {assignment && (
        <div className="media-tabs" role="group" aria-label="Product media mode">
          <button
            aria-pressed={mode === 'images'}
            onClick={() => {
              setMode('images');
              setError('');
            }}
          >
            Images
          </button>
          <button
            aria-pressed={mode === '3d'}
            onClick={() => {
              if (mode === '3d' && !error) {
                setAttempt((n) => n + 1);
                return;
              }
              setError(supportsWebGL() ? '' : '3D is unavailable on this device.');
              setMode('3d');
            }}
          >
            3D View
          </button>
        </div>
      )}
      {error && <p role="status">{error}</p>}
      <div hidden={Boolean(showViewer)}>
        <ProductGallery product={product} />
      </div>
      {showViewer && (
        <MediaBoundary key={`${assignment.id}:${attempt}`} fallback={fallback}>
          <Suspense
            fallback={
              <div className="media-loading" role="status">
                Loading 3D viewer…
              </div>
            }
          >
            <Product3DViewer
              product={product}
              assignment={assignment}
              onError={setError}
            />
          </Suspense>
        </MediaBoundary>
      )}
    </section>
  );
}
