import * as React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRoute } from '@react-navigation/native';

export default function CustomHeader({ navigation }) {
  const route = useRoute();
  const isHomeScreen = route.name === 'Home';

  return (
    <View style={styles.header}>
      <TouchableOpacity
        style={styles.hamburger}
        onPress={() => navigation.toggleDrawer()}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Open navigation drawer"
      >
        <Ionicons name="menu" size={24} color="black" />
      </TouchableOpacity>
      {!isHomeScreen && <Text style={styles.headerTitle}>My App</Text>}
      <TextInput
        style={styles.searchInput}
        placeholder="Search..."
        accessible={true}
        accessibilityLabel="Search bar"
        accessibilityHint="Enter text to search within the app"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#f8f8f8',
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    justifyContent: 'space-between',
  },
  hamburger: {
    flex: 1,
    padding: 10,
  },
  headerTitle: {
    flex: 2,
    fontSize: 20,
    fontWeight: 'bold',
    marginHorizontal: 10,
  },
  searchInput: {
    flex: 9,
    height: 40,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 10,
    backgroundColor: '#fff',
  },
});