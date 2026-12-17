import { useMutation } from '@tanstack/react-query';
import { createCartQueue } from './optimisticCart';
import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { useActorRef, useSelector } from '@xstate/react';
import { cartMachine } from './cartMachine';
import { notify } from '../utils/notifications';
const CartContext = createContext(null);
const storageKey = 'forma-cart-v1';
export function CartProvider({ children }) {
  const actor = useActorRef(cartMachine, {
    input: {
      saved: (() => {
        try {
          return localStorage.getItem(storageKey);
        } catch {
          return null;
        }
      })(),
    },
  });
  const items = useSelector(actor, (snapshot) => snapshot.context.items);
  const mutation = useMutation({
    mutationFn: async (body) => {
      const response = await fetch('/api/cart/mutate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Cart request failed.');
      return data;
    },
    retry: false,
  });
  const queue = useRef(null);
  const getQueue = () => {
    if (!queue.current)
      queue.current = createCartQueue(actor, mutation.mutateAsync, notify);
    return queue.current;
  };
  useEffect(() => {
    const update = ({ detail }) => {
      if (!queue.current)
        queue.current = createCartQueue(actor, mutation.mutateAsync, notify);
      queue.current.inventory(detail);
    };
    window.addEventListener('forma-inventory', update);
    return () => window.removeEventListener('forma-inventory', update);
  }, [actor, mutation.mutateAsync]);
  const pending = useSelector(actor, (snapshot) => snapshot.context.pending || 0);
  const confirmed = useRef(items);
  const send = (event, message) => {
    const fail = window.sessionStorage.getItem('forma-fail-next-cart') === '1';
    window.sessionStorage.removeItem('forma-fail-next-cart');
    getQueue().send(event, message, fail);
  };
  const [storageError, setStorageError] = useState('');
  useEffect(() => {
    if (!pending) confirmed.current = items;
    try {
      localStorage.setItem(storageKey, JSON.stringify(confirmed.current));
    } catch {
      setStorageError(
        'Your browser could not save this bag. Keep this tab open until checkout.',
      );
    }
  }, [items, pending]);
  const value = {
    items,
    pending,
    storageError,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    add: (product, variants, quantity) =>
      send({ type: 'ADD_ITEM', product, variants, quantity }, 'Added to your bag.'),
    update: (key, quantity) =>
      send({ type: 'SET_QUANTITY', key, quantity }, 'Quantity updated.'),
    remove: (key) => send({ type: 'REMOVE_ITEM', key }, 'Product removed.'),
    clear: () => getQueue().clear(),
  };
  return (
    <CartContext.Provider value={value}>
      {pending > 0 && (
        <p className="cart-sync" role="status">
          Saving bag changes…
        </p>
      )}
      {children}
    </CartContext.Provider>
  );
}
export const useCart = () => useContext(CartContext);
