import 'react-native-gesture-handler';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import RootNavigator from './src/navigation/RootNavigator';
import QueryProvider from './src/providers/QueryProvider';
import { useAuthStore } from './src/shared/store/auth.store';

// Prevenir que el splash se oculte automáticamente
SplashScreen.preventAutoHideAsync();

export default function App() {
  const [appReady, setAppReady] = React.useState(false);
  const load = useAuthStore((s) => s.loadToken);

  React.useEffect(() => {
    async function prepare() {
      try {
        // Cargar datos iniciales
        await load();
        
        // Esperar 2 segundos adicionales para mostrar el splash
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (e) {
        console.warn(e);
      } finally {
        setAppReady(true);
      }
    }

    prepare();
  }, []);

  React.useEffect(() => {
    if (appReady) {
      // Ocultar el splash cuando la app esté lista
      SplashScreen.hideAsync();
    }
  }, [appReady]);

  if (!appReady) {
    return null;
  }

  return (
    <View style={styles.container}>
      <QueryProvider>
        <RootNavigator />
      </QueryProvider>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
