'use client';

import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { TextField } from '@shared/components/ui/TextField';
import { IconButton } from '@shared/components/ui/IconButton';
import { Button } from '@shared/components/ui/Button';
import { useCustomers } from '@modules/customers/application/useCustomers';
import { CustomerCard } from '@modules/customers/presentation/components/CustomerCard';
import { useSalesStore } from '../../infrastructure/sales.store';
import type { Customer } from '@modules/customers/domain/customer.model';

export default function SelectCustomerForSaleScreen() {
  const navigation = useNavigation<any>();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { customers, isLoading, totalPages } = useCustomers({ search, page });
  const setCustomer = useSalesStore((s) => s.setCustomer);

  const handleSearch = (text: string) => {
    setSearch(text);
    setPage(1);
  };

  const handleSelectCustomer = (customer: Customer) => {
    setCustomer(customer.id, `${customer.person.firstName} ${customer.person.lastName}`);
    navigation.navigate('SelectProducts');
  };

  const handlePreviousPage = () => {
    if (page > 1) setPage(page - 1);
  };

  const handleNextPage = () => {
    if (page < totalPages) setPage(page + 1);
  };

  const renderCustomer = ({ item }: { item: Customer }) => (
    <View style={styles.customerItem}>
      <View style={styles.customerInfo}>
        <CustomerCard customer={item} />
      </View>
      <Button
        title="Seleccionar"
        onPress={() => handleSelectCustomer(item)}
        style={styles.selectButton}
      />
    </View>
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
        <Text style={styles.headerTitle}>Seleccionar Cliente</Text>
        <View style={{ width: 28 }} />
      </View>

      {/* Search */}
      <View style={styles.searchBar}>
        <TextField
          placeholder="Buscar cliente..."
          value={search}
          onChangeText={handleSearch}
          style={styles.searchField}
        />
      </View>

      {/* Customers List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1976d2" />
        </View>
      ) : (
        <>
          {customers.length > 0 ? (
            <FlatList
              data={customers}
              renderItem={renderCustomer}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
            />
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {search ? 'No se encontraron clientes' : 'No hay clientes registrados'}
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
        </>
      )}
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
  searchBar: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  searchField: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingVertical: 8,
  },
  customerItem: {
    marginHorizontal: 8,
    marginVertical: 6,
    gap: 8,
  },
  customerInfo: {
    flex: 1,
  },
  selectButton: {
    paddingVertical: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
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
