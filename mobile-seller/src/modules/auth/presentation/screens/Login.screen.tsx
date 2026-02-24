import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, Image, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
    if (!username || !password) {
      Alert.alert('Error', 'Por favor ingresa usuario y contraseña');
      return;
    }
    try {
      await loginMutation.mutateAsync({ username, password });
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err.message || 'Error al iniciar sesión';
      Alert.alert('Error de autenticación', errorMessage);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logoContainer}>
            <Image 
              source={require('../../../../../assets/icon.png')} 
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.title}>Ventas AYG</Text>
          </View>
          
          {/* Development credentials banner */}
          {__DEV__ && (
            <View style={styles.devBanner}>
              <Text style={styles.devText}>🔧 Modo Desarrollo</Text>
              <Text style={styles.devCredentials}>Usuario: admin</Text>
              <Text style={styles.devCredentials}>Contraseña: 098098</Text>
            </View>
          )}
          
          <View style={styles.formContainer}>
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
              secureTextEntry
            />
            <Button 
              title={loginMutation.isPending ? "Iniciando sesión..." : "Iniciar sesión"} 
              onPress={handleSubmit}
              disabled={loginMutation.isPending}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1976d2',
  },
  devBanner: {
    backgroundColor: '#fff3cd',
    padding: 12,
    borderRadius: 8,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#ffc107',
  },
  devText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: 4,
  },
  devCredentials: {
    fontSize: 12,
    color: '#856404',
  },
  formContainer: {
    width: '100%',
  },
  password: {
    marginTop: 8,
  },
});

// merged layout styles above; no duplicate `styles` declaration
