import * as React from 'react';
import { View, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import HomeScreen from '../screens/HomeScreen';
import ExploreScreen from '../screens/ExploreScreen';
import ProfileScreen from '../screens/ProfileScreen';
import DrawerTab from './drawer_nav';
import FoodScreen from '../screens/Explore/FoodScreen';
import AdminScreen from '../screens/Explore/AdminScreen';
import EducationScreen from '../screens/Explore/EducationScreen';
import ump_logo from '../assets/ump_logo.png'

const Stack = createNativeStackNavigator();

function RootStack() {
  return (
    <Stack.Navigator initialRouteName="Home" screenOptions={{
      headerTitleAlign: 'center'
    }}>
      <Stack.Screen name="Home" component={DrawerTab} options = {{
          title: "",
          headerShown: false,
        }}/>
      <Stack.Screen name="Explore" component={ExploreScreen} options = {{
        headerShown: false,
      }}/>
      <Stack.Screen
  name="Profile"
  component={ProfileScreen}
  options={{
    title: 'Profile',
    headerRight: () => (
      <Image
        source={ump_logo}
        style={{
          width: 35,
          height: 35,
          marginRight: 10,
          borderRadius: 8,
        }}
        resizeMode="contain"
      />
    ),
  }}
/>

      <Stack.Screen name="Food" component={FoodScreen} />
      <Stack.Screen name="Admin" component={AdminScreen} />
      <Stack.Screen name="Education" component={EducationScreen} />
    </Stack.Navigator>
  );
}

export default RootStack;