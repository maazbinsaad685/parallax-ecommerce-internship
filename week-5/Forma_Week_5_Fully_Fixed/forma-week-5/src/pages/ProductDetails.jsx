import ProductMedia from '../components/media/ProductMedia';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Star } from 'lucide-react';
import { useProducts } from '../hooks/useProducts';
import { formatPrice } from '../utils/catalog';
import EmptyState from '../components/EmptyState';
import ProductPurchase from '../components/ProductPurchase';

export default function ProductDetails() {
  const { id } = useParams();
  const { data: product, loading, error, retry } = useProducts(id);
  return (
    <div className="container page-section product-details-page">
      <Link className="back-link" to="/">
        <ArrowLeft size={16} />
        Back to collection
      </Link>
      {loading ? (
        <div className="detail-layout" role="status" aria-label="Loading product">
          <div aria-hidden="true">
            <div className="detail-media-skeleton-header" />
            <div className="skeleton skeleton-image" />
            <div className="detail-media-skeleton-thumbnails" />
          </div>
          <div className="detail-copy" aria-hidden="true">
            <div className="skeleton skeleton-line short" />
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-line" />
          </div>
        </div>
      ) : error ? (
        <EmptyState
          title="Product unavailable"
          message={error}
          action="Try again"
          onAction={retry}
        />
      ) : (
        <div className="detail-layout">
          <ProductMedia key={product.id} product={product} />
          <div className="detail-copy">
            <span className="eyebrow">
              {product.category} / {product.brand}
            </span>
            <h1>{product.title}</h1>
            <p className="rating">
              <Star size={16} fill="currentColor" />
              {product.rating.toFixed(1)} / 5
            </p>
            <strong className="detail-price">{formatPrice(product.price)}</strong>
            <p>{product.description}</p>
            <ProductPurchase key={product.id} product={product} />
          </div>
        </div>
      )}
    </div>
  );
}
