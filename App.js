import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import RootStack from './navigation/app_nav';
import LogRocket from '@logrocket/react-native';

// Only enable LogRocket in production
if (!__DEV__) {
  LogRocket.init('nfmlrd/ump-map');
}

export default function App() {
  return (
    <NavigationContainer>
      <RootStack />
    </NavigationContainer>
  );
}
