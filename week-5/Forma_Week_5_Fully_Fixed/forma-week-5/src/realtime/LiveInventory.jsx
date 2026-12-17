import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { connectInventory } from './connection';
import { notify } from '../utils/notifications';

import { acceptStocks, withLiveStock } from './stockCache';

export default function LiveInventory() {
  const client = useQueryClient();
  const [status, setStatus] = useState('Connecting');
  const [id, setId] = useState('11');
  const [stock, setStock] = useState('10');
  const connection = useRef(null);
  useEffect(() => {
    const url =
      import.meta.env.VITE_WS_URL ||
      `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/live`;
    const timer = window.setTimeout(() => {
      connection.current = connectInventory(
        url,
        (stocks) => {
          acceptStocks(stocks);
          client.setQueriesData({ queryKey: ['products'] }, (data) =>
            Array.isArray(data)
              ? data.map(withLiveStock)
              : data
                ? withLiveStock(data)
                : data,
          );
          window.dispatchEvent(
            new window.CustomEvent('forma-inventory', { detail: stocks }),
          );
        },
        setStatus,
      );
    }, 0);
    return () => {
      window.clearTimeout(timer);
      connection.current?.stop();
      connection.current = null;
    };
  }, [client]);
  return (
    <div className="live-inventory">
      <span role="status" aria-live="polite" data-status={status}>
        Live stock: {status}
      </span>
      {import.meta.env.DEV && (
        <details>
          <summary>Inventory test tools (development)</summary>
          <label>
            Product ID{' '}
            <input
              type="number"
              value={id}
              onChange={(event) => setId(event.target.value)}
            />
          </label>
          <label>
            Stock{' '}
            <input
              type="number"
              min="0"
              value={stock}
              onChange={(event) => setStock(event.target.value)}
            />
          </label>
          <button
            onClick={async () => {
              try {
                const response = await fetch('/api/dev/stock', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ id: Number(id), stock: Number(stock) }),
                });
                if (!response.ok) throw new Error('Unable to change stock.');
                notify('Shared inventory updated.');
              } catch (error) {
                notify(error.message, true);
              }
            }}
          >
            Set shared stock
          </button>
          <button onClick={() => connection.current?.drop()}>Disconnect socket</button>
        </details>
      )}
    </div>
  );
}
