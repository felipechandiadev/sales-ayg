import React from 'react';
import { View, Text, StyleSheet, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { IconButton } from '@shared/components/ui/IconButton';
import { Button } from '@shared/components/ui/Button';
import { Sidebar } from '@shared/components/ui/Sidebar';
import { useAuthStore } from '@shared/store/auth.store';
import { useSalesStore } from '@modules/sales/infrastructure/sales.store';

export default function HomeScreen() {
  const navigation = useNavigation<any>();
  const [sidebarVisible, setSidebarVisible] = React.useState(false);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const clearCart = useSalesStore((s) => s.clearCart);

  const handleLogout = async () => {
    setSidebarVisible(false);
    await logout();
  };

  const handleNavigate = (screen: string) => {
    navigation.navigate(screen);
  };

  const handleNewSale = () => {
    clearCart(); // Reset any previous cart
    navigation.navigate('SelectCustomerForSale');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Image 
            source={require('../../../../../assets/icon.png')} 
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Ventas AYG</Text>
        </View>
        <IconButton 
          icon="menu"
          size={28}
          color="#1976d2"
          onPress={() => setSidebarVisible(true)}
        />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.welcomeText}>¡Bienvenido!</Text>
        <Text style={styles.subtitle}>Sistema de Ventas para Vendedores</Text>

        <View style={styles.actionsContainer}>
          <Button
            title="+ Nueva Venta"
            onPress={handleNewSale}
            style={styles.newSaleButton}
          />
          
          {/* Additional action buttons can go here */}
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Acciones disponibles</Text>
            <Text style={styles.infoText}>• Nueva Venta: Crea una nueva venta para un cliente</Text>
            <Text style={styles.infoText}>• Clientes: Administra tu base de clientes</Text>
            <Text style={styles.infoText}>• Más funciones están disponibles en el menú</Text>
          </View>
        </View>
      </ScrollView>
      
      <Sidebar 
        visible={sidebarVisible}
        onClose={() => setSidebarVisible(false)}
        userName={user?.userName || 'Usuario'}
        userEmail={user?.mail || ''}
        onLogout={handleLogout}
        onNavigate={handleNavigate}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logo: {
    width: 40,
    height: 40,
    marginRight: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1976d2',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
  },
  actionsContainer: {
    gap: 16,
  },
  newSaleButton: {
    backgroundColor: '#1976d2',
    paddingVertical: 16,
    borderRadius: 8,
  },
  infoCard: {
    backgroundColor: '#f5f5f5',
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#1976d2',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    lineHeight: 20,
  },
});
