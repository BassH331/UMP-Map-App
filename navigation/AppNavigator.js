import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import AppDrawer from '../navigation/AppDrawer';

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <AppDrawer />
    </NavigationContainer>
  );
}
