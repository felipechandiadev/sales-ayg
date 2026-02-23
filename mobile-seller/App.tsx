import 'react-native-gesture-handler';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import RootNavigator from './src/navigation/RootNavigator';
import QueryProvider from './src/providers/QueryProvider';
import { useAuthStore } from './src/shared/store/auth.store';

export default function App() {
  const load = useAuthStore((s) => s.loadToken);
  React.useEffect(() => {
    load();
  }, [load]);

  React.useEffect(() => {
    console.log('[App] rendered');
  }, []);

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
    alignItems: 'center',
    justifyContent: 'center',
  },
});
