import { lazy, Suspense } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import StoreLayout from './layouts/StoreLayout';
import ProductDetails from './pages/ProductDetails';

const Catalog = lazy(() => import('./pages/Catalog'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));

function DeferredPage({ children }) {
  return (
    <Suspense
      fallback={
        <p className="container page-section" role="status">
          Loading page…
        </p>
      }
    >
      {children}
    </Suspense>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route
          index
          element={
            <DeferredPage>
              <Catalog />
            </DeferredPage>
          }
        />
        <Route path="products/:id" element={<ProductDetails />} />
        <Route
          path="cart"
          element={
            <DeferredPage>
              <Cart />
            </DeferredPage>
          }
        />
        <Route
          path="checkout"
          element={
            <DeferredPage>
              <Checkout />
            </DeferredPage>
          }
        />
        <Route
          path="*"
          element={
            <div className="container page-section">
              <h1>Page not found</h1>
              <Link className="button button-primary" to="/">
                Back to collection
              </Link>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
