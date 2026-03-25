import { create } from 'zustand';
import type { SalesCart, SalesItem, Product } from '../domain/sales.model';

interface SalesStore {
  cart: SalesCart | null;
  setCustomer: (customerId: string, customerName: string) => void;
  addItem: (product: Product, quantity: number) => void;
  updateItemQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  getCart: () => SalesCart | null;
}

function calculateTotals(items: SalesItem[]): { subtotal: number; tax: number; total: number } {
  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const tax = 0; // TODO: Calculate based on business rules
  return { subtotal, tax, total: subtotal + tax };
}

export const useSalesStore = create<SalesStore>((set, get) => ({
  cart: null,

  setCustomer: (customerId: string, customerName: string) => {
    set({
      cart: {
        customerId,
        customerName,
        items: [],
        subtotal: 0,
        tax: 0,
        total: 0,
      },
    });
  },

  addItem: (product: Product, quantity: number) => {
    const { cart } = get();
    if (!cart || quantity <= 0) return;

    const existingItem = cart.items.find((item) => item.productId === product.id);
    let newItems: SalesItem[];

    if (existingItem) {
      newItems = cart.items.map((item) =>
        item.productId === product.id
          ? {
              ...item,
              quantity: item.quantity + quantity,
              total: (item.quantity + quantity) * item.price,
            }
          : item
      );
    } else {
      const newItem: SalesItem = {
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity,
        total: product.price * quantity,
      };
      newItems = [...cart.items, newItem];
    }

    const { subtotal, tax, total } = calculateTotals(newItems);
    set({
      cart: {
        ...cart,
        items: newItems,
        subtotal,
        tax,
        total,
      },
    });
  },

  updateItemQuantity: (productId: string, quantity: number) => {
    const { cart } = get();
    if (!cart || quantity < 0) return;

    let newItems: SalesItem[];

    if (quantity === 0) {
      newItems = cart.items.filter((item) => item.productId !== productId);
    } else {
      newItems = cart.items.map((item) =>
        item.productId === productId
          ? {
              ...item,
              quantity,
              total: item.price * quantity,
            }
          : item
      );
    }

    const { subtotal, tax, total } = calculateTotals(newItems);
    set({
      cart: {
        ...cart,
        items: newItems,
        subtotal,
        tax,
        total,
      },
    });
  },

  removeItem: (productId: string) => {
    get().updateItemQuantity(productId, 0);
  },

  clearCart: () => {
    set({ cart: null });
  },

  getCart: () => get().cart,
}));
