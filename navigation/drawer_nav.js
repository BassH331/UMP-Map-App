import React, { createContext, useContext, useState } from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import {
  View,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  Platform,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import HomeScreen from '../screens/HomeScreen';
import ExploreScreen from '../screens/ExploreScreen';
import ProfileScreen from '../screens/ProfileScreen';
import CustomMenuIcon from '../components/CustomMenuIcon';
import {
  DrawerContentScrollView,
  DrawerItemList,
} from '@react-navigation/drawer';
import { Image } from 'react-native';

// Create a context for search functionality
const SearchContext = createContext();

// Provider component to share search state
export const SearchProvider = ({ children }) => {
  const [searchQuery, setSearchQuery] = useState('');
  
  return (
    <SearchContext.Provider value={{ searchQuery, setSearchQuery }}>
      {children}
    </SearchContext.Provider>
  );
};

// Hook to use search context
export const useSearch = () => {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error('useSearch must be used within a SearchProvider');
  }
  return context;
};

// Function to create the search bar for the header
function SearchBar({ navigation }) {
  const { searchQuery, setSearchQuery } = useSearch();

  return (
    <View style={styles.headerContainerDynamic}>
      <View style={[styles.searchBarCustom, {
        left: "7%",
        ...Platform.select({
          ios: {
            left: "-7%"
          }
        })
        }]}>
        <TextInput
          style={styles.searchInputCustom}
          placeholder="Search buildings..."
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <Ionicons 
          name="search-outline" 
          size={20} 
          color="darkblue" 
          left={20} 
          style={{ ...Platform.select({ ios: {left: '39%'}})}}
        />
      </View>
    </View>
  );
}

const Drawer = createDrawerNavigator();

function CustomDrawerContent(props) {
  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={styles.drawerContent}>
      <View style={{ flexDirection: 'row' }}>
        <TouchableOpacity onPress={() => props.navigation.closeDrawer()}>
          <Image
            source={require('../assets/return.png')}
            style={{
              width: 30,
              height: 30,
              marginRight: 'auto',
              marginTop: 6,
              tintColor: 'white',
            }}
            resizeMode="contain"></Image>
        </TouchableOpacity>
        <Image
          source={require('../assets/ump_logo.png')}
          style={{
            width: 71,
            height: 42,
            borderRadius: 26,
            marginLeft: 'auto',
          }}
          resizeMode="stretch"
        />
      </View>
      <View style={styles.headerSection}>
        <Text style={styles.headerText}>UMP Nav App</Text>
      </View>
      <View style={styles.spacer} />
      <DrawerItemList {...props} />
    </DrawerContentScrollView>
  );
}

function DrawerTabNavigator() {
  return (
    <Drawer.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerTitleAlign: 'center',
        headerLeft: () => <CustomMenuIcon />,
        drawerStyle: styles.drawer,
        drawerLabelStyle: styles.drawerLabel,
        drawerActiveTintColor: 'darkblue',
        drawerInactiveTintColor: 'white',
        drawerActiveBackgroundColor: 'white',
      }}
      drawerContent={(props) => <CustomDrawerContent {...props} />}>
      <Drawer.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'Home',
          headerTitle: (props) => <SearchBar {...props} />,
          drawerIcon: ({ focused, color, size }) => (
            <View style={styles.drawerIcons}>
              <Image
                source={require('../assets/home.png')}
                style={{ width: 24, height: 24, tintColor: color }}
                resizeMode="contain"
              />
            </View>
          ),
        }}
      />
      <Drawer.Screen
        name="Explore"
        component={ExploreScreen}
        options={{
          title: 'Explore',
          headerTitle: (props) => <SearchBar {...props} />,
          drawerIcon: ({ focused, color, size }) => (
            <View style={styles.drawerIcons}>
              <Image
                source={require('../assets/compass.png')}
                style={{ width: 24, height: 24, tintColor: color }}
                resizeMode="contain"
              />
            </View>
          ),
        }}
      />
      <Drawer.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          drawerIcon: ({ focused, color, size }) => (
            <View style={styles.drawerIcons}>
              <Image
                source={require('../assets/profile.png')}
                style={{ width: 24, height: 24, tintColor: color }}
                resizeMode="contain"
              />
            </View>
          ),
        }}
      />
      <Drawer.Screen
        name="Favorites"
        component={ExploreScreen}
        options={{
          drawerIcon: ({ focused, color, size }) => (
            <View style={styles.drawerIcons}>
              <Image
                source={require('../assets/favorites.png')}
                style={{ width: 24, height: 24, tintColor: color }}
                resizeMode="contain"
              />
            </View>
          ),
        }}
      />
      <Drawer.Screen
        name="Settings"
        component={ExploreScreen}
        options={{
          drawerIcon: ({ focused, color, size }) => (
            <View style={styles.drawerIcons}>
              <Image
                source={require('../assets/settings.png')}
                style={{ width: 21, height: 21, tintColor: color }}
                resizeMode="contain"
              />
            </View>
          ),
        }}
      />
    </Drawer.Navigator>
  );
}

// Main component that wraps the navigator with the search provider
export default function DrawerTab() {
  return (
    <SearchProvider>
      <DrawerTabNavigator />
    </SearchProvider>
  );
}

const styles = StyleSheet.create({
  drawerContent: {
    backgroundColor: 'darkblue',
  },
  drawer: {
    backgroundColor: 'darkblue',
    width: 250,
  },
  drawerLabel: {
    fontSize: 16,
  },
  drawerIcons: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerSection: {
    alignItems: 'center',
    width: '100%',
    borderRadius: 12,
  },
  headerText: {
    fontSize: 40,
    letterSpacing: 0.4,
    lineHeight: 34,
    fontFamily: 'Questrial-Regular',
    color: '#fff',
    textAlign: 'left',
    width: 164,
    height: 70,
    marginTop: 20,
  },
  spacer: {
    height: 1,
    backgroundColor: '#ccc',
    marginVertical: 10,
  },
  searchBarCustom: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 25,
    paddingHorizontal: 5,
    height: 45,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        height: 35,
        bottom: 4,
        width: '120%'
      },
      android: {
        elevation: 3,
      },
    }),
  },
  searchInputCustom: {
    fontSize: 16,
    color: '#333',
    paddingRight: 10,
    ...Platform.select({
      android: {
        width: '81%',
        left: 10,
        right: 0
      }, 
      ios: {
        width: '70%',
        left: 10,
        right: 0
      }
    })
  },
});