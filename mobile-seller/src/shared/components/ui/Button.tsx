'use client';

import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import React from 'react';

interface ButtonProps {
  title: string;
  onPress: () => void;
  style?: ViewStyle;
  disabled?: boolean;
}

export function Button({ title, onPress, style, disabled }: ButtonProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={[styles.button, style, disabled && styles.disabled]}
    >
      <Text style={styles.text}>{title}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#1976d2',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 4,
    alignItems: 'center',
  },
  disabled: {
    backgroundColor: '#999',
  },
  text: {
    color: '#fff',
    fontSize: 16,
  },
});
