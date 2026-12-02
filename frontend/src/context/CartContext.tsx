import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { cartApi } from '../api/services';
import { errorMessage } from '../api/client';
import type { Cart } from '../types';
import { useToast } from './ToastContext';

interface CartContextValue {
  cart: Cart | null;
  loading: boolean;
  addToCart: (productId: string, quantity?: number) => Promise<boolean>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const run = useCallback(
    async (action: () => Promise<Cart>, success?: string) => {
      try {
        setCart(await action());
        if (success) toast.show(success, 'success');
        return true;
      } catch (err) {
        toast.show(errorMessage(err), 'error');
        return false;
      }
    },
    [toast]
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setCart(await cartApi.get());
    } catch {
      setCart(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      loading,
      refresh,
      addToCart: (id, qty = 1) => run(() => cartApi.add(id, qty), 'Ajouté au panier'),
      updateQuantity: async (id, qty) => {
        await run(() => cartApi.update(id, qty));
      },
      removeItem: async (id) => {
        await run(() => cartApi.remove(id), 'Article retiré');
      },
    }),
    [cart, loading, refresh, run]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart doit être utilisé dans <CartProvider>');
  return ctx;
}
