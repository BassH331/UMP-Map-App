import React from 'react';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import RootStack from './navigation/app_nav';
import LogRocket from '@logrocket/react-native';
import { SettingsProvider, useSettings } from './contexts/SettingsContext';

// Only enable LogRocket in production
if (!__DEV__) {
  LogRocket.init('nfmlrd/ump-map');
}

function AppNavigator() {
  const { darkMode } = useSettings();
  return (
    <NavigationContainer theme={darkMode ? DarkTheme : DefaultTheme}>
      <RootStack />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <AppNavigator />
    </SettingsProvider>
  );
}
