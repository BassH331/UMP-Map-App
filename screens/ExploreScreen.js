import React from 'react';
import { View, Text, Button } from 'react-native';

export default function ExploreScreen({ navigation }) {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text>Explore Categories</Text>
      <Button title="Go to Food" onPress={() => navigation.navigate('Food')} />
      <Button title="Go to Admin" onPress={() => navigation.navigate('Admin')} />
      <Button title="Go to Education" onPress={() => navigation.navigate('Education')} />
    </View>
  );
}
