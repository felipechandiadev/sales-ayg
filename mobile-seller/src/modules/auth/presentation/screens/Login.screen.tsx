'use client';

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { TextField } from '@shared/components/ui/TextField';
import { Button } from '@shared/components/ui/Button';
import { useLogin } from '../hooks/useLogin';
import { useAuthStore } from '@shared/store/auth.store';

export default function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const loginMutation = useLogin();
  const token = useAuthStore((s: any) => s.token);

  useEffect(() => {
    if (token) {
      // navigate to main app or home screen
      // navigation logic not yet implemented
    }
  }, [token]);

  const handleSubmit = async () => {
    try {
      await loginMutation.mutateAsync({ username, password });
    } catch (err: any) {
      Alert.alert('Login failed', err?.response?.data?.message || err.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ventas AYG</Text>
      <TextField
        value={username}
        onChangeText={setUsername}
        placeholder="Usuario"
      />
      <TextField
        value={password}
        onChangeText={setPassword}
        placeholder="Contraseña"
        style={styles.password}
      />
      <Button title="Iniciar sesión" onPress={handleSubmit} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
  },
  password: {
    marginTop: 8,
  },
});

// merged layout styles above; no duplicate `styles` declaration
