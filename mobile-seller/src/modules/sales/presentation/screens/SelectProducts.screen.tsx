'use client';

import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { TextField } from '@shared/components/ui/TextField';
import { IconButton } from '@shared/components/ui/IconButton';
import { Button } from '@shared/components/ui/Button';
import { useProducts } from '../../application/useSales';
import { ProductCard } from '../components/ProductCard';
import { CartSummary } from '../components/CartSummary';
import { useSalesStore } from '../../infrastructure/sales.store';
import type { Product } from '../../domain/sales.model';

export default function SelectProductsScreen() {
  const navigation = useNavigation<any>();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { products, isLoading, totalPages } = useProducts(search, page);
  
  const cart = useSalesStore((s) => s.cart);
  const addItem = useSalesStore((s) => s.addItem);
  const updateItemQuantity = useSalesStore((s) => s.updateItemQuantity);
  const removeItem = useSalesStore((s) => s.removeItem);

  const handleSearch = (text: string) => {
    setSearch(text);
    setPage(1);
  };

  const handleAddToCart = (product: Product, quantity: number) => {
    addItem(product, quantity);
    // Could add a toast notification here
  };

  const handlePreviousPage = () => {
    if (page > 1) setPage(page - 1);
  };

  const handleNextPage = () => {
    if (page < totalPages) setPage(page + 1);
  };

  const handleProceed = () => {
    if (cart && cart.items.length > 0) {
      navigation.navigate('SalesPayment');
    }
  };

  const renderProduct = ({ item }: { item: Product }) => (
    <ProductCard product={item} onAddToCart={handleAddToCart} />
  );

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
        <Text style={styles.headerTitle}>Seleccionar Productos</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Search */}
        <View style={styles.searchBar}>
          <TextField
            placeholder="Buscar producto..."
            value={search}
            onChangeText={handleSearch}
            style={styles.searchField}
          />
        </View>

        {/* Cart Summary - Always visible */}
        {cart && (
          <CartSummary
            cart={cart}
            onUpdateQuantity={updateItemQuantity}
            onRemoveItem={removeItem}
            onProceed={handleProceed}
          />
        )}

        {/* Products List */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1976d2" />
          </View>
        ) : products.length > 0 ? (
          <FlatList
            data={products}
            renderItem={renderProduct}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            contentContainerStyle={styles.listContent}
          />
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {search ? 'No se encontraron productos' : 'No hay productos disponibles'}
            </Text>
          </View>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <View style={styles.footer}>
            <Button
              title="◀ Anterior"
              onPress={handlePreviousPage}
              disabled={page === 1}
              style={styles.pageButton}
            />
            <Text style={styles.pageInfo}>Página {page} de {totalPages}</Text>
            <Button
              title="Siguiente ▶"
              onPress={handleNextPage}
              disabled={page === totalPages}
              style={styles.pageButton}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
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
  searchBar: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchField: {
    flex: 1,
  },
  loadingContainer: {
    paddingVertical: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingVertical: 8,
  },
  emptyContainer: {
    paddingVertical: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#f5f5f5',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    marginBottom: 12,
  },
  pageButton: {
    flex: 1,
  },
  pageInfo: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    minWidth: 120,
    textAlign: 'center',
  },
});
