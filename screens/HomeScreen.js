// screens/HomeScreen.js
import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Alert,
  TouchableOpacity,
  Text,
  ScrollView,
  Platform,
} from 'react-native';
import * as Location from 'expo-location';
import { MapView, Marker, Polyline } from '../components/MapComponents';
import { useSearch } from '../contexts/SearchContext';
import { useNavigation, useRoute } from '@react-navigation/native';
import { fetchAllCoordinates } from '../api/coordinates';

export default function HomeScreen() {
  const { searchQuery, setSearchQuery } = useSearch();
  const navigation = useNavigation();
  const route = useRoute();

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
  const [locationAccuracy, setLocationAccuracy] = useState(null);
  const [venues, setVenues] = useState([]);

  // Load venues from API
  useEffect(() => {
    const loadVenues = async () => {
      try {
        const venueData = await fetchAllCoordinates();
        setVenues(venueData);
      } catch (error) {
        console.error('Error loading venues:', error);
        // Fallback to empty array if API fails
        setVenues([]);
      }
    };
    loadVenues();
  }, []);

  // Handle navigation from Education screen
  useEffect(() => {
    if (route.params?.startNavigation && route.params?.selectedVenue) {
      const venue = route.params.selectedVenue;
      startNavigation(venue);
      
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

        const { latitude, longitude, accuracy } = location.coords;
        const locationData = { latitude, longitude, accuracy };
        setUserLocation(locationData);
        setLocationAccuracy(accuracy);
        setRegion({ latitude, longitude, latitudeDelta: 0.002, longitudeDelta: 0.002 });

        const watcher = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 3000,
            distanceInterval: 5,
          },
          (newLocation) => {
            const { latitude: newLat, longitude: newLng, speed, accuracy } = newLocation.coords;
            const newLocationData = { latitude: newLat, longitude: newLng, accuracy };
            
            setUserLocation(newLocationData);
            setLocationAccuracy(accuracy);
            setCurrentSpeed(speed ? Math.round(speed * 3.6) : 0);

            // Only update map region when actively navigating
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
      if (locationWatcher && locationWatcher.remove) {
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

  const getRoute = async (destination) => {
    if (!userLocation) {
      Alert.alert('Error', 'User location not available');
      return;
    }

    try {
      // Use OpenRouteService API exclusively
      console.log('🌍 Using OpenRouteService API for routing');
      const API_KEY = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjY3MjZjZDdkY2M3ZjQ1ODViNGM5MzU2YTFlODk2NWM4IiwiaCI6Im11cm11cjY0In0='; // Replace with your actual API key
      const response = await fetch(
        `https://api.openrouteservice.org/v2/directions/foot-walking?api_key=${API_KEY}&start=${userLocation.longitude},${userLocation.latitude}&end=${destination.longitude},${destination.latitude}`
      );
      
      const data = await response.json();
      if (data.features && data.features[0]) {
        const coordinates = data.features[0].geometry.coordinates.map(coord => ({
          latitude: coord[1],
          longitude: coord[0],
        }));
        console.log('🗺️ Received route from OpenRouteService');
        setRouteCoordinates(coordinates);
      } else {
        throw new Error('No route found from OpenRouteService');
      }
    } catch (error) {
      console.error('❌ Error fetching route from OpenRouteService:', error.message);
      Alert.alert('Error', 'Unable to fetch route. Please try again.');
    }
  };

  // Helper function to calculate distance between two coordinates
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radius of the Earth in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c * 1000; // Distance in meters
    return distance;
  };

  const handleVenueSelect = (venue) => {
    startNavigation(venue);
  };

  const updateNavigationInfo = (currentLocation) => {
    if (!selectedVenue) return;
    const distance = calculateDistance(
      currentLocation.latitude,
      currentLocation.longitude,
      selectedVenue.latitude,
      selectedVenue.longitude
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
    if (!venue?.latitude || !venue?.longitude) {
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

  // Get accuracy status color
  const getAccuracyColor = () => {
    if (!locationAccuracy) return '#999';
    if (locationAccuracy <= 5) return '#4CAF50'; // Excellent
    if (locationAccuracy <= 15) return '#FFC107'; // Good
    return '#FF5722'; // Poor
  };

  return (
    <View style={styles.container}>
      {Platform.OS !== 'web' ? (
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
          {(searchResults.length > 0 ? searchResults : venues).map((venue, index) => {
            const lat = venue?.latitude;
            const lng = venue?.longitude;

            if (
              typeof lat !== 'number' ||
              typeof lng !== 'number' ||
              isNaN(lat) ||
              isNaN(lng)
            ) {
              return null;
            }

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
            <>
              <Polyline
                coordinates={routeCoordinates}
                strokeColor="#FF0000"
                strokeWidth={5}
                latitudeDelta={0.0005}
                longitudeDelta={0.0005}
              />

            </>
          )}
        </MapView>
      ) : (
        <View style={[styles.map, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f0f0' }]}>
          <Text style={{ fontSize: 18, color: '#666', textAlign: 'center', marginBottom: 20 }}>
            🗺️ UMP Campus Map
          </Text>
          <Text style={{ fontSize: 16, color: '#333', textAlign: 'center', marginBottom: 10 }}>
            {searchResults.length} locations available
          </Text>
          <Text style={{ fontSize: 14, color: '#666', textAlign: 'center' }}>
            Maps are not available on web platform.{'\n'}
            Please use the mobile app for full map features.
          </Text>
        </View>
      )}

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

      {/* Accuracy Indicator */}
      {locationAccuracy && (
        <View style={[styles.accuracyIndicator, { backgroundColor: getAccuracyColor() }]}>
          <Text style={styles.accuracyText}>
            GPS: ±{Math.round(locationAccuracy)}m
          </Text>
        </View>
      )}

      {/* Search Results */}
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
                        venue.latitude,
                        venue.longitude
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

      {/* Navigation Info Panel */}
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
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>GPS Accuracy</Text>
              <Text style={[styles.statValue, { color: getAccuracyColor() }]}>
                ±{locationAccuracy ? Math.round(locationAccuracy) : '?'}m
              </Text>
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

      {/* Real-time GPS Indicator */}
      {isNavigating && (
        <View style={styles.realTimeStatus}>
          <Text style={styles.realTimeText}>🔴 LIVE GPS Tracking</Text>
        </View>
      )}
    </View>
  );
}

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
    zIndex: 1,
  },
  categoryContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingVertical: 10,
    paddingHorizontal: 5,
    zIndex: 1000,
    elevation: 10,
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
  accuracyIndicator: {
    position: 'absolute',
    top: 80,
    right: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 4,
    zIndex: 999,
  },
  accuracyText: {
    color: 'white',
    fontSize: 11,
    fontWeight: 'bold',
  },
  searchResults: {
    position: 'absolute',
    top: 80,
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
    top: 90,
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