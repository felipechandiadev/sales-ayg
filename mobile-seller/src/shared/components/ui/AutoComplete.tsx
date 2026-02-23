'use client';

import React, { useState, useEffect } from 'react';
import { View, TextInput, FlatList, Text, TouchableOpacity, StyleSheet, ViewStyle, TextStyle } from 'react-native';

interface Item {
  label: string;
  value: string;
}

interface AutoCompleteProps {
  items: Item[];
  onSelect: (item: Item) => void;
  placeholder?: string;
  style?: ViewStyle;
  inputStyle?: TextStyle;
}

export function AutoComplete({ items, onSelect, placeholder, style, inputStyle }: AutoCompleteProps) {
  const [query, setQuery] = useState('');
  const [filtered, setFiltered] = useState<Item[]>([]);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (query.length > 0) {
      const f = items.filter((i) =>
        i.label.toLowerCase().includes(query.toLowerCase()),
      );
      setFiltered(f);
      setShow(true);
    } else {
      setFiltered([]);
      setShow(false);
    }
  }, [query, items]);

  const handleSelect = (item: Item) => {
    setQuery(item.label);
    setShow(false);
    onSelect(item);
  };

  return (
    <View style={[styles.container, style]}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={placeholder}
        style={[styles.input, inputStyle]}
      />
      {show && (
        <View style={styles.dropdown}>
          <FlatList
            data={filtered}
            keyExtractor={(i) => i.value}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => handleSelect(item)} style={styles.item}>
                <Text>{item.label}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: 8,
  },
  input: {
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 4,
    padding: 8,
    fontSize: 16,
  },
  dropdown: {
    position: 'absolute',
    top: 48,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderColor: '#ccc',
    borderWidth: 1,
    maxHeight: 150,
    zIndex: 1000,
  },
  item: {
    padding: 8,
  },
});
