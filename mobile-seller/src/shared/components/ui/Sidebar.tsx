import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { IconButton } from './IconButton';

const { width } = Dimensions.get('window');
const SIDEBAR_WIDTH = width * 0.75;

interface SidebarProps {
  visible: boolean;
  onClose: () => void;
  userName?: string;
  userEmail?: string;
  onLogout?: () => void;
  onNavigate?: (screen: string) => void;
}

export function Sidebar({ visible, onClose, userName, userEmail, onLogout, onNavigate }: SidebarProps) {
  const slideAnim = React.useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;

  React.useEffect(() => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: -SIDEBAR_WIDTH,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      onRequestClose={onClose}
      animationType="none"
    >
      <View style={styles.overlay}>
        <TouchableOpacity 
          style={styles.backdrop} 
          activeOpacity={1} 
          onPress={onClose}
        />
        <Animated.View 
          style={[
            styles.sidebar,
            { transform: [{ translateX: slideAnim }] }
          ]}
        >
          <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerContent}>
                <Text style={styles.userName}>{userName || 'Usuario'}</Text>
                <Text style={styles.userEmail}>{userEmail || ''}</Text>
              </View>
              <IconButton 
                icon="close" 
                onPress={onClose}
                size={24}
                color="#666"
              />
            </View>

            {/* Menu Items */}
            <View style={styles.menuItems}>
              <TouchableOpacity 
                style={styles.menuItem}
                onPress={() => {
                  onNavigate?.('Home');
                  onClose();
                }}
              >
                <IconButton icon="home" size={24} color="#1976d2" onPress={() => {}} />
                <Text style={styles.menuText}>Inicio</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.menuItem}>
                <IconButton icon="shopping-cart" size={24} color="#1976d2" onPress={() => {}} />
                <Text style={styles.menuText}>Ventas</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.menuItem}
                onPress={() => {
                  onNavigate?.('Customers');
                  onClose();
                }}
              >
                <IconButton icon="people" size={24} color="#1976d2" onPress={() => {}} />
                <Text style={styles.menuText}>Clientes</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.menuItem}>
                <IconButton icon="inventory" size={24} color="#1976d2" onPress={() => {}} />
                <Text style={styles.menuText}>Productos</Text>
              </TouchableOpacity>

              <View style={styles.divider} />

              <TouchableOpacity style={styles.menuItem}>
                <IconButton icon="settings" size={24} color="#666" onPress={() => {}} />
                <Text style={styles.menuText}>Configuración</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.menuItem} onPress={onLogout}>
                <IconButton icon="logout" size={24} color="#d32f2f" onPress={() => {}} />
                <Text style={[styles.menuText, styles.logoutText]}>Cerrar sesión</Text>
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 0,
  },
  sidebar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f5f5f5',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerContent: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
  },
  menuItems: {
    flex: 1,
    paddingTop: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  menuText: {
    fontSize: 16,
    color: '#333',
    marginLeft: 16,
  },
  logoutText: {
    color: '#d32f2f',
  },
  divider: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 8,
    marginHorizontal: 16,
  },
});
