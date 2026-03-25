import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { Button } from '@shared/components/ui/Button';
import { IconButton } from '@shared/components/ui/IconButton';
import type { SalesCart, SalesItem } from '../domain/sales.model';

interface CartSummaryProps {
  cart: SalesCart;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceed?: () => void;
}

export function CartSummary({ cart, onUpdateQuantity, onRemoveItem, onProceed }: CartSummaryProps) {
  const renderCartItem = ({ item }: { item: SalesItem }) => (
    <View style={styles.cartItem}>
      <View style={styles.itemDetails}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemPrice}>${item.price.toFixed(2)} × {item.quantity}</Text>
      </View>

      <View style={styles.itemControls}>
        <IconButton
          icon="remove"
          size={20}
          onPress={() => onUpdateQuantity(item.productId, item.quantity - 1)}
        />
        <Text style={styles.itemQuantity}>{item.quantity}</Text>
        <IconButton
          icon="add"
          size={20}
          onPress={() => onUpdateQuantity(item.productId, item.quantity + 1)}
        />
        <IconButton
          icon="close"
          size={20}
          color="#d32f2f"
          onPress={() => onRemoveItem(item.productId)}
        />
      </View>

      <Text style={styles.itemTotal}>${item.total.toFixed(2)}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Resumen del Carrito</Text>

      {cart.items.length > 0 ? (
        <>
          <FlatList
            data={cart.items}
            renderItem={renderCartItem}
            keyExtractor={(item) => item.productId}
            scrollEnabled={false}
            style={styles.itemsList}
          />

          <View style={styles.totals}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal:</Text>
              <Text style={styles.totalValue}>${cart.subtotal.toFixed(2)}</Text>
            </View>
            {cart.tax > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Impuesto:</Text>
                <Text style={styles.totalValue}>${cart.tax.toFixed(2)}</Text>
              </View>
            )}
            <View style={[styles.totalRow, styles.totalFinal]}>
              <Text style={styles.totalLabelFinal}>Total:</Text>
              <Text style={styles.totalValueFinal}>${cart.total.toFixed(2)}</Text>
            </View>
          </View>

          {onProceed && (
            <Button
              title="Continuar con Pago"
              onPress={onProceed}
              style={styles.proceedButton}
            />
          )}
        </>
      ) : (
        <Text style={styles.emptyText}>El carrito está vacío</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginHorizontal: 8,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  itemsList: {
    maxHeight: 300,
  },
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    gap: 8,
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  itemPrice: {
    fontSize: 12,
    color: '#666',
  },
  itemControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemQuantity: {
    fontSize: 12,
    minWidth: 24,
    textAlign: 'center',
    color: '#333',
  },
  itemTotal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1976d2',
    minWidth: 70,
    textAlign: 'right',
  },
  totals: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  totalLabel: {
    fontSize: 12,
    color: '#666',
  },
  totalValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
  },
  totalFinal: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    marginBottom: 0,
  },
  totalLabelFinal: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  totalValueFinal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1976d2',
  },
  proceedButton: {
    marginTop: 12,
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingVertical: 20,
  },
});
