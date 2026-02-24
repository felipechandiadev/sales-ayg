'use client';

import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { TextField } from '@shared/components/ui/TextField';
import { IconButton } from '@shared/components/ui/IconButton';
import { Button } from '@shared/components/ui/Button';
import { useCustomers } from '../../application/useCustomers';
import { CustomerCard } from '../components/CustomerCard';

export default function CustomersScreen() {
  const navigation = useNavigation<any>();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { customers, isLoading, totalPages, pageSize } = useCustomers({ search, page });

  const handleSearch = (text: string) => {
    setSearch(text);
    setPage(1); // Reset to first page on search
  };

  const handlePreviousPage = () => {
    if (page > 1) {
      setPage(page - 1);
    }
  };

  const handleNextPage = () => {
    if (page < totalPages) {
      setPage(page + 1);
    }
  };

  const renderCustomer = ({ item }: any) => (
    <CustomerCard customer={item} />
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header with back button */}
      <View style={styles.headerBar}>
        <IconButton
          icon="arrow-back"
          size={28}
          color="#1976d2"
          onPress={() => navigation.goBack()}
        />
        <Text style={styles.headerTitle}>Clientes</Text>
        <View style={{ width: 28 }} />
      </View>

      {/* Search header */}
      <View style={styles.header}>
        <TextField
          placeholder="Buscar cliente..."
          value={search}
          onChangeText={handleSearch}
          style={styles.searchField}
        />
        <IconButton
          icon="add"
          size={28}
          color="#1976d2"
          onPress={() => {
            // TODO: Navigate to create customer screen
            console.log('Navigate to create customer');
          }}
        />
      </View>

      {/* Customers list */}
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

          {/* Pagination footer */}
          {totalPages > 1 && (
            <View style={styles.footer}>
              <Button
                title="◀ Anterior"
                onPress={handlePreviousPage}
                disabled={page === 1}
                style={styles.pageButton}
              />

              <Text style={styles.pageInfo}>
                Página {page} de {totalPages}
              </Text>

              <Button
                title="Siguiente ▶"
                onPress={handleNextPage}
                disabled={page === totalPages}
                style={styles.pageButton}
              />
            </View>
          )}

          {/* Items per page info */}
          <View style={styles.infoFooter}>
            <Text style={styles.infoText}>
              Mostrando {customers.length} de {pageSize} clientes por página
            </Text>
          </View>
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    textAlign: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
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
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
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
  infoFooter: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#fafafa',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  infoText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
});
