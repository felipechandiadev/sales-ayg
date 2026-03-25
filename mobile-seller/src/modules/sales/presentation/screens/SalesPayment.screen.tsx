'use client';

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { IconButton } from '@shared/components/ui/IconButton';
import { Button } from '@shared/components/ui/Button';
import { CartSummary } from '../components/CartSummary';
import { useSalesStore } from '../../infrastructure/sales.store';

export default function SalesPaymentScreen() {
  const navigation = useNavigation<any>();
  const cart = useSalesStore((s) => s.cart);
  const clearCart = useSalesStore((s) => s.clearCart);
  const updateItemQuantity = useSalesStore((s) => s.updateItemQuantity);
  const removeItem = useSalesStore((s) => s.removeItem);

  const handleConfirmSale = () => {
    // TODO: Send sale to backend
    clearCart();
    navigation.navigate('Home');
  };

  if (!cart) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <Text>No hay carrito</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.headerBar}>
        <IconButton
          icon="arrow-back"
          size={28}
          color="#1976d2"
          onPress={() => navigation.goBack()}
        />
        <Text style={styles.headerTitle}>Forma de Pago</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={styles.content}>
        {/* Cart Summary */}
        <CartSummary
          cart={cart}
          onUpdateQuantity={updateItemQuantity}
          onRemoveItem={removeItem}
        />

        {/* Payment Methods (TODO) */}
        <View style={styles.paymentSection}>
          <Text style={styles.sectionTitle}>Métodos de Pago</Text>
          <Text style={styles.placeholder}>
            [Sección de métodos de pago - Próximamente]
          </Text>
        </View>

        {/* Confirm Button */}
        <Button
          title="Confirmar Venta"
          onPress={handleConfirmSale}
          style={styles.confirmButton}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  paymentSection: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 16,
    marginVertical: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  placeholder: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    paddingVertical: 20,
  },
  confirmButton: {
    marginVertical: 12,
  },
});
