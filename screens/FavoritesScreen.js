import * as React from 'react';
import { View, Text, Button } from 'react-native';
import { NavigationContainer, Navigation} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {useNavigation} from '@react-navigation/native';
import ExploreScreen from '../screens/ExploreScreen'; 

export default function FavoritesScreen() {

  const navigation = useNavigation();

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>Favorites Screen</Text>
    </View>
  );
}