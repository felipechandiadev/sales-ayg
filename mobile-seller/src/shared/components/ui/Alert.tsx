'use client';

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface AlertProps {
  message: string;
  type?: 'success' | 'error' | 'warning' | 'info';
}

export function Alert({ message, type = 'info' }: AlertProps) {
  const backgroundColor =
    type === 'success'
      ? '#4caf50'
      : type === 'error'
      ? '#f44336'
      : type === 'warning'
      ? '#ff9800'
      : '#2196f3';

  return (
    <View style={[styles.container, { backgroundColor }]}> 
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 10,
    borderRadius: 4,
    marginVertical: 8,
  },
  text: {
    color: '#fff',
    fontSize: 14,
  },
});
