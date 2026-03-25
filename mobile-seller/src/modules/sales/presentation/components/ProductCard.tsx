import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Button } from '@shared/components/ui/Button';
import type { Product } from '../domain/sales.model';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const [quantity, setQuantity] = React.useState(1);

  const handleIncrement = () => setQuantity(q => q + 1);
  const handleDecrement = () => setQuantity(q => (q > 1 ? q - 1 : 1));
  const handleAdd = () => {
    onAddToCart(product, quantity);
    setQuantity(1); // Reset quantity after adding
  };

  return (
    <View style={styles.card}>
      <View style={styles.content}>
        <Text style={styles.productName}>{product.name}</Text>
        {product.description && <Text style={styles.description}>{product.description}</Text>}
        <Text style={styles.price}>${product.price?.toFixed(2) || '0.00'}</Text>
      </View>

      <View style={styles.quantityControl}>
        <Button
          title="−"
          onPress={handleDecrement}
          style={styles.quantityButton}
        />
        <Text style={styles.quantityText}>{quantity}</Text>
        <Button
          title="+"
          onPress={handleIncrement}
          style={styles.quantityButton}
        />
        <Button
          title="Agregar"
          onPress={handleAdd}
          style={styles.addButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginHorizontal: 8,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  content: {
    marginBottom: 12,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  description: {
    fontSize: 12,
    color: '#666',
    marginBottom: 8,
  },
  price: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1976d2',
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  quantityButton: {
    flex: 0.15,
    minHeight: 32,
  },
  quantityText: {
    flex: 0.2,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  addButton: {
    flex: 0.5,
  },
});
