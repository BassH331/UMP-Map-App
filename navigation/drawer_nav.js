import React from 'react';
import CustomExploreHeader from '../components/CustomExploreHeader';
import { createDrawerNavigator } from '@react-navigation/drawer';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Platform,
} from 'react-native';
import HomeScreen from '../screens/HomeScreen';
import ExploreScreen from '../screens/ExploreScreen';
import ProfileScreen from '../screens/ProfileScreen';
import CustomMenuIcon from '../components/CustomMenuIcon';
import {
  DrawerContentScrollView,
  DrawerItemList,
} from '@react-navigation/drawer';
import { Image } from 'react-native';

const Drawer = createDrawerNavigator();

function CustomDrawerContent(props) {
  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={styles.drawerContent}>
      <View style={{ flexDirection: 'row' }}>
        <TouchableOpacity onPress={() => props.navigation.closeDrawer()}>
          <Image
            source={require('../assets/return.png')} // Adjust path as needed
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
          source={require('../assets/ump_logo.png')} // Adjust path as needed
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

function DrawerTab() {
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
         headerTitle: () => <CustomExploreHeader />,

          drawerIcon: ({ focused, color, size }) => (
            <View style={styles.drawerIcons}>
              <Image
                source={require('../assets/home.png')} // Adjust path as needed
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
          headerTitle: () => <CustomExploreHeader />,
          drawerIcon: ({ focused, color, size }) => (
            <View style={styles.drawerIcons}>
              <Image
                source={require('../assets/compass.png')} // Adjust path as needed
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
                source={require('../assets/profile.png')} // Adjust path as needed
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
                source={require('../assets/favorites.png')} // Adjust path as needed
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
                source={require('../assets/settings.png')} // Adjust path as needed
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
  }
});

export default DrawerTab;