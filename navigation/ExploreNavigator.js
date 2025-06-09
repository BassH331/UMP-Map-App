import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import ExploreScreen from '../screens/ExploreScreen';
import FoodScreen from '../screens/Explore/FoodScreen';
import AdminScreen from '../screens/Explore/AdminScreen';
import EducationScreen from '../screens/Explore/EducationScreen';

const Stack = createNativeStackNavigator();

export default function ExploreNavigator() {
  return (
    <Stack.Navigator initialRouteName="Explore">
      <Stack.Screen name="Explore" component={ExploreScreen} />
      <Stack.Screen name="Food" component={FoodScreen} />
      <Stack.Screen name="Admin" component={AdminScreen} />
      <Stack.Screen name="Education" component={EducationScreen} />
    </Stack.Navigator>
  );
}