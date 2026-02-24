import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Customer } from '../../domain/customer.model';

interface CustomerCardProps {
  customer: Customer;
  onPress?: () => void;
}

export function CustomerCard({ customer, onPress }: CustomerCardProps) {
  const fullName = customer.person.businessName || 
    `${customer.person.firstName} ${customer.person.lastName}`;
  
  const balance = customer.currentBalance || 0;
  const balanceColor = balance > 0 ? '#d32f2f' : '#388e3c';

  return (
    <View style={styles.card}>
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.name}>{fullName}</Text>
          <Text style={styles.dni}>RUT: {customer.person.documentNumber}</Text>
          <View style={styles.balanceRow}>
            <Text style={styles.balanceLabel}>Saldo: </Text>
            <Text style={[styles.balance, { color: balanceColor }]}>
              ${balance.toLocaleString('es-CL')}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 12,
    marginVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  container: {
    padding: 12,
  },
  content: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  dni: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 13,
    color: '#666',
    fontWeight: '600',
  },
  balance: {
    fontSize: 14,
    fontWeight: 'bold',
  },
});
