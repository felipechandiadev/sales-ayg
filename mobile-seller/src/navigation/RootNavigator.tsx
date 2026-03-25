import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '@modules/auth/presentation/screens/Login.screen';
import HomeScreen from '@modules/home/presentation/screens/Home.screen';
import CustomersScreen from '@modules/customers/presentation/screens/Customers.screen';
import SelectCustomerForSaleScreen from '@modules/sales/presentation/screens/SelectCustomerForSale.screen';
import SelectProductsScreen from '@modules/sales/presentation/screens/SelectProducts.screen';
import SalesPaymentScreen from '@modules/sales/presentation/screens/SalesPayment.screen';
import { useAuthStore } from '@shared/store/auth.store';

const Stack = createNativeStackNavigator();

function AppStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Customers" component={CustomersScreen} />
      <Stack.Screen name="SelectCustomerForSale" component={SelectCustomerForSaleScreen} />
      <Stack.Screen name="SelectProducts" component={SelectProductsScreen} />
      <Stack.Screen name="SalesPayment" component={SalesPaymentScreen} />
    </Stack.Navigator>
  );
}

export default function RootNavigator() {
  const token = useAuthStore((s) => s.token);
  React.useEffect(() => {
    console.log('[RootNavigator] token =', token);
  }, [token]);
  return (
    <NavigationContainer>
      {token ? <AppStack /> : <Stack.Navigator screenOptions={{ headerShown: false }}><Stack.Screen name="Login" component={LoginScreen} /></Stack.Navigator>}
    </NavigationContainer>
  );
}
