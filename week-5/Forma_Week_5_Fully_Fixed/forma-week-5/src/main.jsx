import { retireMockWorker } from './mocks/retireMockWorker';
import Toasts from './components/Toasts';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './styles.css';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './api/client';
import { CartProvider } from './state/CartContext';

async function startApp() {
  if (await retireMockWorker()) return;
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <CartProvider>
          <BrowserRouter>
            <App />
            <Toasts />
          </BrowserRouter>
        </CartProvider>
      </QueryClientProvider>
    </React.StrictMode>,
  );
}

startApp().catch(() => {
  document.getElementById('root').innerHTML = `
    <main class="startup-error"><h1>We couldn’t start the store</h1>
    <p>Reload this page to try again.</p>
    <button onclick="location.reload()">Reload store</button></main>`;
});
