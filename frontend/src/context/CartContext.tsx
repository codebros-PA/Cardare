import React, { createContext, useContext, useEffect, useState } from 'react';
import { CartItem, Product } from '../types';
import { useToast } from './ToastContext';

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  totalCount: number;
  subtotalCents: number;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, qty?: number) => void;
  updateQty: (productId: number, delta: number) => void;
  removeItem: (productId: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue>({
  items: [],
  isOpen: false,
  totalCount: 0,
  subtotalCents: 0,
  openCart: () => {},
  closeCart: () => {},
  addItem: () => {},
  updateQty: () => {},
  removeItem: () => {},
  clearCart: () => {},
});

const STORAGE_KEY = 'cardare_cart_v1';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignora erro de quota
    }
  }, [items]);

  const addItem = (product: Product, qty = 1) => {
    if (product.stock_qty <= 0) {
      showToast('Este produto está esgotado no momento.');
      return;
    }
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx >= 0) {
        const currentQty = prev[idx].quantity;
        const nextQty = Math.min(product.stock_qty, currentQty + qty);
        if (nextQty === currentQty) {
          showToast('Quantidade máxima disponível em estoque atingida.');
          return prev;
        }
        const copy = [...prev];
        copy[idx] = { product, quantity: nextQty };
        showToast('Quantidade atualizada no carrinho!');
        return copy;
      }
      const allowed = Math.min(product.stock_qty, qty);
      showToast('Produto adicionado ao carrinho!');
      return [...prev, { product, quantity: allowed }];
    });
  };

  const updateQty = (productId: number, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const next = Math.max(0, Math.min(item.product.stock_qty, item.quantity + delta));
          return { ...item, quantity: next };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (productId: number) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const clearCart = () => setItems([]);

  const totalCount = items.reduce((acc, i) => acc + i.quantity, 0);
  const subtotalCents = items.reduce(
    (acc, i) => acc + i.quantity * i.product.effective_price_cents,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        totalCount,
        subtotalCents,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
        addItem,
        updateQty,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
