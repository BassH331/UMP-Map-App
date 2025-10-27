// screens/HomeScreen.js
import React, { useState, useEffect, useRef } from 'react';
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
import { MapView, Marker, Polyline, Circle } from '../components/MapComponents';
import { getAccuracyRadius } from '../utils/geoVisuals';
import { useSearch } from '../contexts/SearchContext';
import { useNavigation, useRoute } from '@react-navigation/native';
import { fetchAllCoordinates } from '../api/coordinates';
import { useSettings } from '../contexts/SettingsContext';
import NavigationPanel from '../components/NavigationPanel';
import { fetchRouteByName } from '../api/routes';
import { isSimilar, bestMatches, generateNameVariants } from '../utils/nameMatch';
import { loadRoutesCache, findRouteByNameSimilar, findBestRoutes, getRoutesCache } from '../utils/routeCache';
import RouteToggle from '../components/RouteToggle';
import RoutePicker from '../components/RoutePicker';
import theme from '../utils/theme';
import TutorialOverlay from '../components/TutorialOverlay';
import { Ionicons } from '@expo/vector-icons';
import tutorialBus from '../utils/tutorialBus';


export default function HomeScreen() {
  const { searchQuery, setSearchQuery } = useSearch();
  const navigation = useNavigation();
  const route = useRoute();
  const { autoZoom, mapViewType, showBuildingNames } = useSettings();

  const [region, setRegion] = useState({
    latitude: -25.43652,
    longitude: 30.9818,
    latitudeDelta: 0.001,
    longitudeDelta: 0.001,
  });
  const [userLocation, setUserLocation] = useState(null);
  const [isFollowingUser, setIsFollowingUser] = useState(true);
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
  const [panelVisible, setPanelVisible] = useState(true);
  const [routingSource, setRoutingSource] = useState(null);
  const [routingStatus, setRoutingStatus] = useState(null);
  const [routingError, setRoutingError] = useState(null);
  const [routingMode, setRoutingMode] = useState('ors');

  // Guard to avoid recursive region updates
  const isProgrammaticRegionChange = useRef(false);
  const lastProgrammaticRegionChangeAt = useRef(0);
  const isRegionDifferent = (a, b) => {
    if (!a || !b) return true;
    const eps = 1e-6;
    return (
      Math.abs(a.latitude - b.latitude) > eps ||
      Math.abs(a.longitude - b.longitude) > eps ||
      Math.abs(a.latitudeDelta - b.latitudeDelta) > eps ||
      Math.abs(a.longitudeDelta - b.longitudeDelta) > eps
    );
  };
  const [routePickerVisible, setRoutePickerVisible] = useState(false);
  const [routePickerTitle, setRoutePickerTitle] = useState('Choose a campus cache route');
  const [tutorialVisible, setTutorialVisible] = useState(false);
  const [routeOptions, setRouteOptions] = useState([]);
  const [highlights, setHighlights] = useState({});
  const [fetchError, setFetchError] = useState(null);
  const [tutorialFlags, setTutorialFlags] = useState({ categoryPressed: false, venueSelected: false, retryPressed: false });

  useEffect(() => {
    setTutorialVisible(true);
  }, []);

  // Load venues from API
  useEffect(() => {
    const loadVenues = async () => {
      try {
        const venueData = await fetchAllCoordinates();
        setVenues(venueData);
        setFetchError(null);
      } catch (error) {
        console.error('Error loading venues:', error);
        setVenues([]);
        setFetchError(error?.message || 'Failed to fetch venues');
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
          accuracy: Location.Accuracy.Balanced, // More stable than BestForNavigation
          timeout: 10000,
        });

        const { latitude, longitude, accuracy } = location.coords;
        const locationData = { latitude, longitude, accuracy };
        setUserLocation(locationData);
        setLocationAccuracy(accuracy);
        // Mark programmatic change before updating region
        isProgrammaticRegionChange.current = true;
        lastProgrammaticRegionChangeAt.current = Date.now();
        setRegion({ latitude, longitude, latitudeDelta: 0.002, longitudeDelta: 0.002 });

        const watcher = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 5000, // 5 seconds - reduces frequent updates
            distanceInterval: 8, // 8 meters - filters small GPS movements
          },
          (newLocation) => {
            const { latitude: newLat, longitude: newLng, speed, accuracy } = newLocation.coords;
            const newLocationData = { latitude: newLat, longitude: newLng, accuracy };
            
            // Filter out small movements when stationary to reduce GPS drift
            if (userLocation) {
              const movementDistance = calculateDistance(
                newLat, newLng, userLocation.latitude, userLocation.longitude
              );
              
              const isStationary = !speed || speed < 0.5; // Less than 0.5 m/s
              const isSmallMovement = movementDistance < 3; // Less than 3 meters
              
              if (isStationary && isSmallMovement && accuracy > 10) {
                // Skip this update - likely GPS drift
                return;
              }
            }
            
            setUserLocation(newLocationData);
            setLocationAccuracy(accuracy);
            setCurrentSpeed(speed ? Math.round(speed * 3.6) : 0);

            // Only update map region when actively navigating, auto-zoom enabled, and moving significantly
            if (selectedVenue && isNavigating && autoZoom && isFollowingUser) {
              const movementDistance = userLocation ? calculateDistance(
                newLat, newLng, userLocation.latitude, userLocation.longitude
              ) : 10; // Default to significant movement if no previous location
              
              if (!speed || speed < 0.5) {
                // If stationary, only update region for significant movements
                if (movementDistance > 5) {
                  updateNavigationInfo(newLocationData);
                  // Mark programmatic change before updating region
                  isProgrammaticRegionChange.current = true;
                  lastProgrammaticRegionChangeAt.current = Date.now();
                  setRegion(prevRegion => ({
                    ...prevRegion,
                    latitude: newLat,
                    longitude: newLng,
                  }));
                }
              } else {
                // If moving, update normally
                updateNavigationInfo(newLocationData);
                // Mark programmatic change before updating region
                isProgrammaticRegionChange.current = true;
                lastProgrammaticRegionChangeAt.current = Date.now();
                setRegion(prevRegion => ({
                  ...prevRegion,
                  latitude: newLat,
                  longitude: newLng,
                }));
              }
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
    // Use fuzzy matching against venue names
    const filtered = bestMatches(searchQuery, venues, (v) => v.name || '');
    setSearchResults(filtered);
    setShowSearchResults(true);
  }, [searchQuery, venues]);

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
      // Ensure route cache is loaded
      await loadRoutesCache().catch(() => {});

      // Respect routing mode
      if (routingMode === 'ors') {
        setRoutingSource('OpenRouteService');
        setRoutingStatus('Fetching route');
        setRoutingError(null);
        const API_KEY = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjY3MjZjZDdkY2M3ZjQ1ODViNGM5MzU2YTFlODk2NWM4IiwiaCI6Im11cm11cjY0In0=';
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
          setRoutingSource('OpenRouteService');
          setRoutingStatus('Route received');
          setRoutingError(null);
          setRouteCoordinates(coordinates);
          return;
        } else {
          throw new Error('No route found from OpenRouteService');
        }
      }

      // Campus-only mode
      // First, try cached campus routes by similar name and let user choose
      if (destination?.name) {
        const options = findBestRoutes(destination.name, 5) || [];
        if (options.length > 0) {
          if (options.length === 1) {
            const cached = options[0];
            const points = cached.coordinates || cached.pathPoints || cached.points || [];
            const normalized = Array.isArray(points) ? points.map(p => {
              if (Array.isArray(p) && p.length >= 2 && typeof p[0] === 'number' && typeof p[1] === 'number') {
                return { latitude: p[1], longitude: p[0] };
              }
              if (p && typeof p === 'object') {
                const lat = p.latitude ?? p.lat;
                const lon = p.longitude ?? p.lon ?? p.lng;
                if (typeof lat === 'number' && typeof lon === 'number') {
                  return { latitude: lat, longitude: lon };
                }
              }
              return null;
            }).filter(Boolean) : [];
            if (normalized.length > 1) {
              console.log('🧭 Using cached campus route:', cached.name);
              setRoutingSource('Campus API (cache)');
              setRoutingStatus('Route received');
              setRoutingError(null);
              setRouteCoordinates(normalized);
              return; // Done
            }
          } else {
            console.log(`🧭 Found ${options.length} cached campus routes`);
            setRoutingSource('Campus API (cache)');
            setRoutingStatus(`Routes found (${options.length})`);
            setRoutingError(null);
            setRouteCoordinates([]);
            setRouteOptions(options);
            setRoutePickerVisible(true);
            return; // Wait for user to choose
          }
        }
      }

      // Try campus API route by name (with variants)
      console.log('🧭 Campus API: fetching route by name', destination?.name);
      setRoutingSource('Campus API');
      setRoutingStatus('Fetching route');
      setRoutingError(null);
      if (destination?.name) {
        const variants = generateNameVariants(destination.name);
        for (const variant of variants) {
          try {
            const route = await fetchRouteByName(variant);
            const points = route.coordinates || route.pathPoints || route.points || [];
            if (Array.isArray(points) && points.length > 1) {
              const normalized = points.map(p => {
                if (Array.isArray(p) && p.length >= 2 && typeof p[0] === 'number' && typeof p[1] === 'number') {
                  return { latitude: p[1], longitude: p[0] };
                }
                if (p && typeof p === 'object') {
                  const lat = p.latitude ?? p.lat;
                  const lon = p.longitude ?? p.lon ?? p.lng;
                  if (typeof lat === 'number' && typeof lon === 'number') {
                    return { latitude: lat, longitude: lon };
                  }
                }
                return null;
              }).filter(Boolean);
              if (normalized.length > 1) {
                console.log('🧭 Using campus API route:', variant);
                setRoutingSource('Campus API');
                setRoutingStatus('Route received');
                setRoutingError(null);
                setRouteCoordinates(normalized);
                return; // Done
              }
            }
          } catch (e) {
            console.warn(`Campus API route not available for variant "${variant}"`, e.message);
          }
        }
        // In campus-only mode, do not fallback to ORS
        setRoutingStatus('Campus route unavailable');
        setRoutingSource('Campus API');
        setRoutingError('Campus route not found');
        return;
      }
    } catch (error) {
      console.error('❌ Routing error:', { message: error.message, stack: error.stack });
      setRoutingError(error.message);
      setRoutingStatus('Routing failed');
      Alert.alert('Routing Error', 'Unable to fetch route. Please try again.');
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
    tutorialBus.emit('venueSelected');
    setTutorialFlags(f => ({ ...f, venueSelected: true }));
    // Do not auto-start navigation; just select the venue
    setSelectedVenue(venue);
    setPanelVisible(true);
    setShowSearchResults(false);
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

    // Removed auto-start alert to reduce interruption; start is explicit
    // Alert.alert(
    //   '🚀 Navigation Started',
    //   `Real-time navigation to ${venue.name} has started.`,
    //   [{ text: 'OK' }]
    // );
  };

  const stopNavigation = () => {
    setIsNavigating(false);
    setSelectedVenue(null);
    setRouteCoordinates([]);
    setDistanceToDestination(null);
    Alert.alert('Navigation Stopped', 'You have stopped navigation.');
  };

  const onSelectCachedRoute = (opt) => {
    try {
      const points = opt?.coordinates || opt?.pathPoints || opt?.points || [];
      const normalized = Array.isArray(points) ? points.map(p => {
        if (Array.isArray(p) && p.length >= 2 && typeof p[0] === 'number' && typeof p[1] === 'number') {
          return { latitude: p[1], longitude: p[0] };
        }
        if (p && typeof p === 'object') {
          const lat = p.latitude ?? p.lat;
          const lon = p.longitude ?? p.lon ?? p.lng;
          if (typeof lat === 'number' && typeof lon === 'number') {
            return { latitude: lat, longitude: lon };
          }
        }
        return null;
      }).filter(Boolean) : [];
      if (normalized.length > 1) {
        setRoutingSource('Campus API (cache)');
        setRoutingStatus('Route selected');
        setRoutingError(null);
        setRouteCoordinates(normalized);
      } else {
        setRoutingError('Cached route invalid');
        setRoutingStatus('Route invalid');
      }
    } catch (e) {
      setRoutingError(e.message);
    } finally {
      setRoutePickerVisible(false);
    }
  };

  const handleCategoryPress = (screenName) => {
    navigation.navigate(screenName);
    tutorialBus.emit('categoryPressed');
    setTutorialFlags(f => ({ ...f, categoryPressed: true }));
  };

  // Get accuracy status color
  const getAccuracyColor = () => {
    if (!locationAccuracy) return '#999';
    if (locationAccuracy <= 5) return '#4CAF50'; // Excellent
    if (locationAccuracy <= 15) return '#FFC107'; // Good
    return '#FF5722'; // Poor
  };

  const retryLoadVenues = async () => {
    try {
      setFetchError(null);
      const venueData = await fetchAllCoordinates();
      setVenues(venueData);
      tutorialBus.emit('retryPressed');
      setTutorialFlags(f => ({ ...f, retryPressed: true }));
    } catch (error) {
      console.error('Error loading venues:', error);
      setFetchError(error?.message || 'Failed to fetch venues');
    }
  };

  const tutorialSteps = [
    {
      title: 'Pick a category',
      icon: 'list-outline',
      description: 'Tap any category chip to explore venues.',
      callout: 'Try tapping one of these chips',
      highlightKey: 'categoryBar',
      requireEvent: 'categoryPressed',
      validateKey: 'categoryPressed',
    },
    {
      title: 'Select a destination',
      icon: 'location-outline',
      description: 'Choose a venue from the list or map.',
      callout: 'Tap a venue to continue',
      highlightKey: 'mapArea',
      requireEvent: 'venueSelected',
      validateKey: 'venueSelected',
    },
    fetchError ? {
      title: 'Recover from network errors',
      icon: 'warning-outline',
      description: 'Use Retry when data fails to load.',
      callout: 'Tap Retry to try loading again',
      highlightKey: 'retryButton',
      requireEvent: 'retryPressed',
      validateKey: 'retryPressed',
    } : {
      title: 'Navigation tips',
      icon: 'compass-outline',
      description: 'Use the navigation panel and live status during trips.',
    },
  ];

  return (
    <View style={styles.container}>
      {Platform.OS !== 'web' ? (
        <MapView
          style={styles.map}
          onLayout={(e) => {
            const layout = e?.nativeEvent?.layout;
            if (!layout) return;
            setHighlights(h => ({ ...h, mapArea: layout }));
          }}
          region={region}
          showsUserLocation={true}
          followsUserLocation={isNavigating && isFollowingUser}
          showsMyLocationButton={true}
          minZoomLevel={14}
          maxZoomLevel={20}
          mapType={mapViewType}
          onRegionChangeComplete={(newRegion) => {
            // Ignore events shortly after programmatic changes
            if (isProgrammaticRegionChange.current || (Date.now() - lastProgrammaticRegionChangeAt.current) < 200) {
              isProgrammaticRegionChange.current = false;
              return;
            }
            // Only commit if significantly different to avoid redundant renders
            if (isRegionDifferent(region, newRegion)) {
              setRegion(newRegion);
            }
            if (userLocation) {
              const drift = calculateDistance(
                newRegion.latitude,
                newRegion.longitude,
                userLocation.latitude,
                userLocation.longitude
              );
              if (drift > 30) {
                setIsFollowingUser(false);
              }
            }
          }}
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
                title={showBuildingNames ? venue.name : undefined}
                description={showBuildingNames ? 'Tap to start real-time navigation' : undefined}
                pinColor={selectedVenue?.name === venue.name ? 'red' : 'blue'}
                onPress={() => handleVenueSelect(venue)}
                onCalloutPress={() => handleVenueSelect(venue)}
              />
            );
          })}

          {userLocation && locationAccuracy && (
            <Circle
              center={{ latitude: userLocation.latitude, longitude: userLocation.longitude }}
              radius={getAccuracyRadius(locationAccuracy)}
              strokeColor="rgba(30,144,255,0.6)"
              fillColor="rgba(30,144,255,0.2)"
            />
          )}

          {routeCoordinates.length > 1 && (
            <Polyline
              coordinates={routeCoordinates}
              strokeColor="#FF0000"
              strokeWidth={5}
            />
          )}
        </MapView>
      ) : (
        <View style={[styles.map, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f0f0' }]}
          onLayout={(e) => {
            const layout = e?.nativeEvent?.layout;
            if (!layout) return;
            setHighlights(h => ({ ...h, mapArea: layout }));
          }}
        >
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

      <View style={styles.categoryContainer}
        onLayout={(e) => {
          const layout = e?.nativeEvent?.layout;
          if (!layout) return;
          setHighlights(h => ({ ...h, categoryBar: layout }));
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScrollContent}
        >
          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('Food')}
          >
            <Ionicons name="fast-food" size={16} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.categoryButtonText}>Food & Dining</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('Admin')}
          >
            <Ionicons name="business" size={16} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.categoryButtonText}>Admin Offices</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('Education')}
          >
            <Ionicons name="school" size={16} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.categoryButtonText}>Lectures</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('Libraries')}
          >
            <Ionicons name="book" size={16} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.categoryButtonText}>Libraries</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('ComputerLabs')}
          >
            <Ionicons name="code" size={16} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.categoryButtonText}>Computer Labs</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('ParkingBay')}
          >
            <Ionicons name="car" size={16} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.categoryButtonText}>Parking</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.categoryButton}
            onPress={() => handleCategoryPress('Residence')}
          >
            <Ionicons name="home" size={16} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.categoryButtonText}>Residences</Text>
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
                  <Text style={styles.navigateHint}>Tap to select, then press Start</Text>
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
        <NavigationPanel
          visible={panelVisible}
          destinationName={selectedVenue.name}
          distance={distanceToDestination}
          speed={currentSpeed}
          accuracy={locationAccuracy}
          onStop={stopNavigation}
          onHide={() => setPanelVisible(false)}
          onShow={() => setPanelVisible(true)}
          liveBadge={true}
        />
      )}

      {/* Start Navigation CTA */}
      {selectedVenue && !isNavigating && (
        <TouchableOpacity
          style={styles.navigateButton}
          onPress={() => startNavigation(selectedVenue)}
          activeOpacity={0.8}
        >
          <Text style={styles.navigateButtonText}>Start Navigation</Text>
        </TouchableOpacity>
      )}

      {/* Real-time GPS Indicator */}
      {isNavigating && (
        <>
          <View style={styles.realTimeStatus}>
            <Text style={styles.realTimeText}>🔴 LIVE GPS Tracking</Text>
          </View>
          <View style={[styles.routingStatusBanner, { backgroundColor: routingError ? theme.colors.dangerGlass : theme.colors.primaryGlass }] }>
            {routingError ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={styles.routingStatusText}>Error: {routingError}</Text>
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={() => {
                    if (selectedVenue) {
                      console.log('🔁 Retrying route for', selectedVenue.name);
                      setRoutingStatus('Retrying');
                      setRoutingError(null);
                      getRoute(selectedVenue);
                    } else {
                      Alert.alert('Retry Unavailable', 'No destination selected to retry.');
                    }
                  }}
                >
                  <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>

                <Text
                  style={[styles.routingStatusText, { flex: 1, marginRight: 8 }]}
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  Routing: {routingSource || 'Unknown'} — {routingStatus || 'Idle'}
                </Text>

                 <RouteToggle mode={routingMode} onChange={async (m) => {
                   setRoutingMode(m);
                   setRoutingError(null);
                   if (m === 'campus') {
                     await loadRoutesCache();
                     let options = [];
                     if (selectedVenue?.name) {
                       options = findBestRoutes(selectedVenue.name, 8);
                       setRoutePickerTitle(`Campus Cache — Matches for "${selectedVenue.name}"`);
                     } else if (searchQuery && searchQuery.trim() !== '') {
                       options = findBestRoutes(searchQuery.trim(), 20);
                       setRoutePickerTitle(`Campus Cache — Matches for "${searchQuery.trim()}"`);
                     } else {
                       options = getRoutesCache().slice(0, 20);
                       setRoutePickerTitle('Campus Cache — Popular routes');
                     }
                     setRouteOptions(options);
                     setRoutePickerVisible(true);
                   } else {
                     setRoutePickerVisible(false);
                     if (m === 'ors' && selectedVenue) {
                       getRoute(selectedVenue);
                     }
                   }
                 }} />
              </View>
            )}
          </View>
        </>
      )}
      <RoutePicker
        visible={routingMode === 'campus' && routePickerVisible}
        options={routeOptions}
        title={routePickerTitle}
        onSelect={onSelectCachedRoute}
        onClose={() => setRoutePickerVisible(false)}
      />

      <TutorialOverlay
        visible={tutorialVisible}
        steps={tutorialSteps}
        highlights={highlights}
        validation={tutorialFlags}
        onSkip={() => setTutorialVisible(false)}
        onDone={() => setTutorialVisible(false)}
      />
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
    backgroundColor: theme.colors.primary,
    marginHorizontal: 6,
    minWidth: 100,
    alignItems: 'center',
    flexDirection: 'row',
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
    backgroundColor: theme.colors.danger,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  stopNavigationText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  realTimeStatus: {
    position: 'absolute',
    top: 90,
    left: 20,
    backgroundColor: theme.colors.dangerGlass,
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
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  navigateButton: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: theme.colors.primaryGlass,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    zIndex: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  navigateButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  routingStatusBanner: {
    position: 'absolute',
    top: 130,
    left: 20,
    right: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    zIndex: 996,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  routingStatusText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 10,
    borderWidth: 1,
    borderColor: theme.colors.surface,
  },
  retryText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  fetchErrorBanner: {
    position: 'absolute',
    top: 88,
    left: 20,
    right: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    zIndex: 997,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
});