'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { productsService } from '../infrastructure/products.service';
import type { Product, SalesCart, SalesItem } from '../domain/sales.model';

const PAGE_SIZE = 10;

export function useProducts(search?: string, page: number = 1) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['products', search, page],
    queryFn: () =>
      productsService.getProducts({
        search,
        page,
        limit: PAGE_SIZE,
      }),
  });

  const products = data?.data || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return {
    products,
    isLoading,
    error,
    total,
    totalPages,
    pageSize: PAGE_SIZE,
  };
}

export function useCart() {
  const [cart, setCart] = useState<SalesCart | null>(null);

  const setCustomer = (customerId: string, customerName: string) => {
    setCart({
      customerId,
      customerName,
      items: [],
      subtotal: 0,
      tax: 0,
      total: 0,
    });
  };

  const addItem = (product: Product, quantity: number) => {
    if (!cart || quantity <= 0) return;

    setCart((prevCart) => {
      if (!prevCart) return prevCart;

      const existingItem = prevCart.items.find((item) => item.productId === product.id);

      if (existingItem) {
        // Update quantity if product already exists
        const updatedItems = prevCart.items.map((item) =>
          item.productId === product.id
            ? {
                ...item,
                quantity: item.quantity + quantity,
                total: (item.quantity + quantity) * item.price,
              }
            : item
        );
        return calculateTotals(prevCart, updatedItems);
      }

      // Add new item
      const newItem: SalesItem = {
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity,
        total: product.price * quantity,
      };

      return calculateTotals(prevCart, [...prevCart.items, newItem]);
    });
  };

  const updateItemQuantity = (productId: string, quantity: number) => {
    if (!cart || quantity < 0) return;

    setCart((prevCart) => {
      if (!prevCart) return prevCart;

      if (quantity === 0) {
        // Remove item
        const updatedItems = prevCart.items.filter((item) => item.productId !== productId);
        return calculateTotals(prevCart, updatedItems);
      }

      // Update quantity
      const updatedItems = prevCart.items.map((item) =>
        item.productId === productId
          ? {
              ...item,
              quantity,
              total: item.price * quantity,
            }
          : item
      );

      return calculateTotals(prevCart, updatedItems);
    });
  };

  const removeItem = (productId: string) => {
    updateItemQuantity(productId, 0);
  };

  const clearCart = () => {
    setCart(null);
  };

  return {
    cart,
    setCustomer,
    addItem,
    updateItemQuantity,
    removeItem,
    clearCart,
  };
}

function calculateTotals(cart: SalesCart, items: SalesItem[]): SalesCart {
  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const tax = 0; // TODO: Calculate tax based on business rules
  const total = subtotal + tax;

  return {
    ...cart,
    items,
    subtotal,
    tax,
    total,
  };
}
