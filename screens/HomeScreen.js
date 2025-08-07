// screens/HomeScreen.js
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Alert,
  TouchableOpacity,
  Text,
  ScrollView,
} from 'react-native';
import * as Location from 'expo-location';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { useSearch } from '../navigation/drawer_nav';
import { useNavigation, useRoute } from '@react-navigation/native';
import { fetchAllCoordinates } from '../api/coordinates.js'; // ✅ correct import
import { fetchRouteByName } from '../api/routes';
import { LOCAL_ROUTES } from '../data/routesData';


export default function HomeScreen() {
  const { searchQuery, setSearchQuery } = useSearch();
  const navigation = useNavigation();
  const route = useRoute(); // ✅ MOVED INSIDE THE COMPONENT
  const [venues, setVenues] = useState([]);


  useEffect(() => {
  const loadBuildings = async () => {
    try {
      console.log('🕵️ Attempting to load all buildings...');
      const data = await fetchAllCoordinates();
      console.log('✅ Received buildings data:', data);

      const formatted = data.map(building => {
        const lat = building.latitude;
        const lng = building.longitude;
        console.log(`📍 Building: ${building.name}, Lat: ${lat}, Lng: ${lng}`);

        return {
          ...building,
          coords: { lat, lng }
        };
      });

      setVenues(formatted);
      console.log('🏁 All venues set successfully.');
    } catch (err) {
      console.error('❌ Error fetching buildings in useEffect:', err.message);
    }
  };

  loadBuildings();
}, []);




  
  const [region, setRegion] = useState({
    latitude: -25.43652,
    longitude: 30.9818,
    latitudeDelta: 0.001,
    longitudeDelta: 0.001,
  });
  const [userLocation, setUserLocation] = useState(null);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [locationWatcher, setLocationWatcher] = useState(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [distanceToDestination, setDistanceToDestination] = useState(null);

  // ✅ Handle navigation from Education screen
  useEffect(() => {
    if (route.params?.startNavigation && route.params?.selectedVenue) {
      const venue = route.params.selectedVenue;
      startNavigation(venue);
      
      // Clear the params to prevent re-triggering
      navigation.setParams({
        startNavigation: null,
        selectedVenue: null
      });
    }
  }, [route.params]);

  // Request location permission and start tracking
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location access was denied. Enable it in settings.');
        return;
      }

      try {
        let location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.BestForNavigation,
          distanceInterval: 1,
        });

        const { latitude, longitude } = location.coords;
        const locationData = { latitude, longitude };
        setUserLocation(locationData);
        setRegion({ latitude, longitude, latitudeDelta: 0.002, longitudeDelta: 0.002 });

        const watcher = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 1000,
            distanceInterval: 1,
          },
          (newLocation) => {
            const { latitude: newLat, longitude: newLng, speed } = newLocation.coords;
            const newLocationData = { latitude: newLat, longitude: newLng };

            setUserLocation(newLocationData);
            setCurrentSpeed(speed ? Math.round(speed * 3.6) : 0);

            if (selectedVenue && isNavigating) {
              updateNavigationInfo(newLocationData);
              setRegion(prevRegion => ({
                ...prevRegion,
                latitude: newLat,
                longitude: newLng,
              }));
            }
          }
        );
        setLocationWatcher(watcher);
      } catch (error) {
        console.log('Location error:', error);
        Alert.alert('Location Error', 'Could not get your location.');
      }
    })();

    return () => {
      if (locationWatcher) {
        locationWatcher.remove();
      }
    };
  }, [selectedVenue, isNavigating]);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }
    const filtered = venues.filter(venue =>
      venue.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setSearchResults(filtered);
    setShowSearchResults(true);
  }, [searchQuery]);

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
    setShowSearchResults(false);
  };

  const findNearestBuilding = (location, buildings) => {
  let closest = null;
  let minDistance = Infinity;

  for (const building of buildings) {
    if (!building?.coords?.lat || !building?.coords?.lng) continue;

    const dist = calculateDistance(
      location.latitude,
      location.longitude,
      building.coords.lat,
      building.coords.lng
    );

    if (dist < minDistance) {
      minDistance = dist;
      closest = building;
    }
  }

  return minDistance <= 30 ? closest : null; // only return if within 30m
};


  const getRoute = async (destination) => {
  if (!userLocation) {
    Alert.alert('Error', 'User location not available');
    return;
  }

  try {
    const closestBuilding = findNearestBuilding(userLocation, venues);

    if (!closestBuilding || !closestBuilding.name || !destination?.name) {
      throw new Error("Could not determine valid start or destination building");
    }

    const startKeyword = extractKeyword(closestBuilding.name);
    const endKeyword = extractKeyword(destination.name);
    const routeName = `${startKeyword} to ${endKeyword}`.toLowerCase().trim();

    console.log('🧭 Searching for local route:', routeName);

    const routeData = LOCAL_ROUTES.find(r =>
      r.name.toLowerCase().trim() === routeName
    );

    if (routeData?.coordinates?.length) {
      const formattedRoute = routeData.coordinates.map((coord) => ({
        latitude: coord.lat,
        longitude: coord.lng
      }));
      console.log('🧩 Formatted route coordinates:', formattedRoute);

      setRouteCoordinates(formattedRoute);
      return;
    }

    throw new Error('Route not found in local array');
  } catch (error) {
    console.warn('⚠️ Local route fallback:', error.message);
    drawStraightLine(destination);
  }
};

  const drawStraightLine = (destination) => {
    if (!userLocation) return;
    setRouteCoordinates([
      { latitude: userLocation.latitude, longitude: userLocation.longitude },
      { latitude: destination.coords.lat, longitude: destination.coords.lng },
    ]);
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c * 1000;
    return Math.round(d);
  };

  const extractKeyword = (name = '') => {
  const importantWords = name.toLowerCase().split(' ')
      .filter(word =>
        word.length > 3 &&
        !['building', 'block', 'hall', 'side', 'residence', 'res'].includes(word)
      );
    return importantWords[0] || name.toLowerCase(); // fallback to full name
  };

  const handleVenueSelect = (venue) => {
    startNavigation(venue);
  };

  const updateNavigationInfo = (currentLocation) => {
    if (!selectedVenue) return;
    const distance = calculateDistance(
      currentLocation.latitude,
      currentLocation.longitude,
      selectedVenue.coords.lat,
      selectedVenue.coords.lng
    );
    setDistanceToDestination(distance);

    if (distance <= 10) {
      setIsNavigating(false);
      Alert.alert(
        '🎉 Destination Reached!',
        `You have arrived at ${selectedVenue.name}`,
        [{ text: 'OK', onPress: () => {
          setSelectedVenue(null);
          setRouteCoordinates([]);
          setDistanceToDestination(null);
        }}]
      );
    }
  };

  const startNavigation = (venue) => {
  if (!venue?.coords?.lat || !venue?.coords?.lng) {
    Alert.alert("Invalid Location", "This venue doesn't have valid coordinates.");
    return;
  }

  setSelectedVenue(venue);
  setIsNavigating(true);
  setShowSearchResults(false);
  clearSearch();
  getRoute(venue);

  Alert.alert(
    '🚀 Navigation Started',
    `Real-time navigation to ${venue.name} has started.`,
    [{ text: 'OK' }]
  );
};


  const stopNavigation = () => {
    setIsNavigating(false);
    setSelectedVenue(null);
    setRouteCoordinates([]);
    setDistanceToDestination(null);
    Alert.alert('Navigation Stopped', 'You have stopped navigation.');
  };

  const handleCategoryPress = (screenName) => {
    navigation.navigate(screenName);
  };

  return (
    <View style={styles.container}>
      {/* 🗺️ Map View - MOVED FIRST to be behind other elements */}
      <MapView
        style={styles.map}
        region={region}
        showsUserLocation={true}
        followUserLocation={isNavigating}
        showsMyLocationButton={true}
        minZoomLevel={14}
        maxZoomLevel={20}
        mapType="satellite"
      >
        {venues.map((venue, index) => {
          const lat = venue?.coords?.lat;
          const lng = venue?.coords?.lng;

          if (
            typeof lat !== 'number' ||
            typeof lng !== 'number' ||
            isNaN(lat) ||
            isNaN(lng)
          ) {
            //console.log('❌ Skipping invalid venue:', venue.name, lat, lng);
            return null;
          }

          //console.log('📍 Rendering:', venue.name, lat, lng); // <-- TEMP LOG

          return (
            <Marker
              key={venue._id || index}
              coordinate={{ latitude: lat, longitude: lng }}
              title={venue.name}
              description="Tap to start real-time navigation"
              pinColor={selectedVenue?.name === venue.name ? 'red' : 'blue'}
              onCalloutPress={() => handleVenueSelect(venue)}
            />
          );
        })}


        {routeCoordinates.length > 0 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="#FF0000"
            strokeWidth={5}
            latitudeDelta={0.0005}
            longitudeDelta={0.0005}
          />
        )}
      </MapView>

      {/* 🔝 SCROLLABLE CATEGORY BAR - Now positioned absolutely on top */}
      <View style={styles.categoryContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScrollContent}
        >
          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('Food')}
          >
            <Text style={styles.categoryButtonText}>🍽️ Food</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('Admin')}
          >
            <Text style={styles.categoryButtonText}>🏢 Admin</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('Education')}
          >
            <Text style={styles.categoryButtonText}>🎓 Lecture Venues</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('Libraries')}
          >
            <Text style={styles.categoryButtonText}>📚 Libraries</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('ComputerLabs')}
          >
            <Text style={styles.categoryButtonText}>💻 Computer Labs</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('ParkingBay')}
          >
            <Text style={styles.categoryButtonText}>🚗 Parking</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('Residence')}
          >
            <Text style={styles.categoryButtonText}>Residence</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* 🔍 Search Results */}
      {showSearchResults && searchResults.length > 0 && (
        <View style={styles.searchResults}>
          <ScrollView>
            <Text style={styles.searchResultsHeader}>Search Results:</Text>
            {searchResults.map((venue, index) => (
              <View key={index} style={styles.searchResultContainer}>
                <TouchableOpacity
                  style={styles.searchResultItem}
                  onPress={() => handleVenueSelect(venue)}
                >
                  <Text style={styles.searchResultName}>{venue.name}</Text>
                  {userLocation && (
                    <Text style={styles.searchResultDistance}>
                      {calculateDistance(
                        userLocation.latitude,
                        userLocation.longitude,
                        venue.coords.lat,
                        venue.coords.lng
                      )}m away
                    </Text>
                  )}
                  <Text style={styles.navigateHint}>Tap to start real-time navigation</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {showSearchResults && searchResults.length === 0 && searchQuery.trim() !== '' && (
        <View style={styles.searchResults}>
          <Text style={styles.noResultsText}>No buildings found matching "{searchQuery}"</Text>
          <TouchableOpacity onPress={clearSearch} style={styles.clearSearchButton}>
            <Text style={styles.clearSearchText}>Clear Search</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 🧭 Navigation Info Panel */}
      {selectedVenue && isNavigating && (
        <View style={styles.navigationInfo}>
          <Text style={styles.navigationTitle}>🧭 Navigating to:</Text>
          <Text style={styles.destinationText}>{selectedVenue.name}</Text>
          <View style={styles.navigationStats}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Distance</Text>
              <Text style={styles.statValue}>
                {distanceToDestination ? `${distanceToDestination}m` : 'Calculating...'}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Speed</Text>
              <Text style={styles.statValue}>{currentSpeed} km/h</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.stopNavigationButton}
            onPress={stopNavigation}
          >
            <Text style={styles.stopNavigationText}>Stop Navigation</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* 🔴 Real-time GPS Indicator */}
      {isNavigating && (
        <View style={styles.realTimeStatus}>
          <Text style={styles.realTimeText}>🔴 LIVE GPS Tracking</Text>
        </View>
      )}
    </View>
  );
}

// ✅ Updated Styles with proper layering
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1, // Lower z-index so other elements appear on top
  },
  categoryContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingVertical: 10,
    paddingHorizontal: 5,
    zIndex: 1000, // Very high z-index to ensure visibility
    elevation: 10, // High elevation for Android
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  categoryScrollContent: {
    flexDirection: 'row',
    paddingHorizontal: 5,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#007AFF',
    marginHorizontal: 6,
    minWidth: 100,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  categoryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  searchResults: {
    position: 'absolute',
    top: 80, // Adjusted to account for category bar
    left: 20,
    right: 20,
    backgroundColor: 'white',
    borderRadius: 10,
    maxHeight: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 8,
    zIndex: 999,
  },
  searchResultsHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    color: '#333',
  },
  searchResultContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  searchResultItem: {
    padding: 15,
  },
  searchResultName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  searchResultDistance: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  navigateHint: {
    fontSize: 12,
    color: '#007AFF',
    marginTop: 3,
    fontStyle: 'italic',
  },
  noResultsText: {
    padding: 20,
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
  },
  clearSearchButton: {
    backgroundColor: '#007AFF',
    marginHorizontal: 20,
    marginBottom: 15,
    padding: 10,
    borderRadius: 8,
  },
  clearSearchText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  navigationInfo: {
    position: 'absolute',
    bottom: 50,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    padding: 20,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 8,
    zIndex: 998,
  },
  navigationTitle: {
    color: '#4CAF50',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  destinationText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  navigationStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 15,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    color: '#AAA',
    fontSize: 12,
  },
  statValue: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 2,
  },
  stopNavigationButton: {
    backgroundColor: '#FF4444',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  stopNavigationText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  realTimeStatus: {
    position: 'absolute',
    top: 90, // Adjusted to account for category bar
    left: 20,
    backgroundColor: 'rgba(255, 0, 0, 0.9)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 6,
    zIndex: 997,
  },
  realTimeText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
});