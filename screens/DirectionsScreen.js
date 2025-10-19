// screens/DirectionsScreen.js
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  View, 
  TouchableOpacity, 
  StyleSheet, 
  ActivityIndicator,
  Alert,
  Text,
  Platform,
  Animated,
  PanResponder,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { fetchCoordinateByName } from '../api/coordinates';
import * as Location from 'expo-location';
import { MapView, Marker, Polyline } from '../components/MapComponents';
import { useSettings } from '../contexts/SettingsContext';

export default function DirectionsScreen({ route }) {
  const navigation = useNavigation();
  const { destination } = route.params;
  const mapRef = useRef(null);
  const apiTimeout = useRef(null);
  const { autoZoom, mapViewType, showBuildingNames } = useSettings();

  // Get screen dimensions
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;

  // Animation values for draggable panel
  const panelPosition = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const [panelVisible, setPanelVisible] = useState(true);

  // Combined state for better performance
  const [state, setState] = useState({
    coords: null,
    userLocation: null,
    routeCoordinates: [],
    isNavigating: false,
    distance: null,
    accuracy: null,
    speed: 0,
    loading: true,
    region: {
      latitude: -25.43652,
      longitude: 30.9818,
      latitudeDelta: 0.002,
      longitudeDelta: 0.002,
    }
  });

  // Memoized distance calculation
  const calculateDistance = useCallback((lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 1000);
  }, []);



  // PanResponder for draggable navigation panel
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return Math.abs(gestureState.dx) > 5 || Math.abs(gestureState.dy) > 5;
      },
      onPanResponderGrant: () => {
        panelPosition.setOffset({
          x: panelPosition.x._value,
          y: panelPosition.y._value,
        });
      },
      onPanResponderMove: Animated.event(
        [null, { dx: panelPosition.x, dy: panelPosition.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: (evt, gestureState) => {
        panelPosition.flattenOffset();
        
        // Snap to edges if dragged too far
        const { x, y } = gestureState;
        let finalX = panelPosition.x._value;
        let finalY = panelPosition.y._value;
        
        // Keep panel within screen bounds
        const panelWidth = screenWidth - 40; // Account for margins
        const panelHeight = 200; // Approximate panel height
        
        if (finalX < -panelWidth / 2) finalX = -panelWidth / 2;
        if (finalX > panelWidth / 2) finalX = panelWidth / 2;
        if (finalY < -screenHeight / 2 + 100) finalY = -screenHeight / 2 + 100;
        if (finalY > screenHeight / 2 - panelHeight) finalY = screenHeight / 2 - panelHeight;
        
        Animated.spring(panelPosition, {
          toValue: { x: finalX, y: finalY },
          useNativeDriver: false,
        }).start();
      },
    })
  ).current;

  useFocusEffect(
  useCallback(() => {
    let isActive = true;
    
    const loadData = async () => {
      try {
        // Load destination coordinates
        const coords = await fetchCoordinateByName(destination.name);

        if (isActive) {
          setState(prev => ({
            ...prev,
            coords,
            loading: false,
            region: coords
              ? {
                  latitude: coords.latitude,
                  longitude: coords.longitude,
                  latitudeDelta: 0.002,
                  longitudeDelta: 0.002,
                }
              : prev.region, // Keep previous region if coords not found
          }));
        }

        if (!coords) {
          console.warn(`⚠️ Coordinates not found for ${destination.name}`);
        }

      } catch (err) {
        if (isActive) {
          setState(prev => ({ ...prev, loading: false }));
          console.error('❌ Failed to load coordinates:', err);
          Alert.alert('Error', 'Failed to load destination coordinates. Please try again.');
        }
      }
    };

    loadData();
    
    // Cleanup function for this effect
    return () => { 
      isActive = false; 
    };
  }, [destination.name])
);


  // Location handling with optimized updates and proper cleanup
  useEffect(() => {
    let watcher;
    let isMounted = true;
    
    const startWatching = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          console.warn('Location permission not granted');
          return;
        }

        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.BestForNavigation,
          timeout: 10000, // 10 second timeout
        });

        if (!isMounted) return;

        setState(prev => ({
          ...prev,
          userLocation: location.coords,
          accuracy: location.coords.accuracy,
          region: {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            latitudeDelta: 0.002,
            longitudeDelta: 0.002,
          }
        }));

        watcher = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 2000, // Increased to reduce battery usage
            distanceInterval: 2, // Increased to reduce updates
          },
          (newLocation) => {
            if (!isMounted) return;
            
            try {
              const { coords } = newLocation;
              setState(prev => {
                if (!prev.coords) return prev;
                
                const distance = calculateDistance(
                  coords.latitude,
                  coords.longitude,
                  prev.coords.latitude,
                  prev.coords.longitude
                );

                const next = {
                  ...prev,
                  userLocation: coords,
                  accuracy: coords.accuracy,
                  speed: coords.speed ? Math.round(coords.speed * 3.6) : 0,
                  distance,
                };

                if (prev.isNavigating && autoZoom) {
                  next.region = {
                    latitude: coords.latitude,
                    longitude: coords.longitude,
                    latitudeDelta: prev.region.latitudeDelta,
                    longitudeDelta: prev.region.longitudeDelta,
                  };
                }

                return next;
              });
            } catch (error) {
              console.error('Error processing location update:', error);
            }
          }
        );

      } catch (error) {
        console.error('Location initialization error:', error);
        if (isMounted) {
          Alert.alert('Location Error', 'Unable to access location services. Please check your permissions.');
        }
      }
    };

    startWatching();

    // Cleanup function
    return () => {
      isMounted = false;
      if (watcher && watcher.remove) {
        try {
          watcher.remove();
        } catch (error) {
          console.error('Error removing location watcher:', error);
        }
      }
    };
  }, [calculateDistance]);

  // Navigation functions with improved error handling
  const getRoute = useCallback(async () => {
    if (!state.userLocation || !state.coords) {
      console.warn('Missing location data for route calculation');
      Alert.alert('Error', 'Location data not available. Please wait for GPS to initialize.');
      return;
    }

    try {
      console.log('🌍 Using OpenRouteService API for routing');
      
      // Clear any existing timeout
      if (apiTimeout.current) {
        clearTimeout(apiTimeout.current);
        apiTimeout.current = null;
      }

      // Show loading state
      setState(prev => ({
        ...prev,
        isNavigating: true,
        routeCoordinates: [] // Clear previous route
      }));

      try {
        console.log('🌍 Making API request to OpenRouteService...');
        console.log('Request coordinates:', {
          start: [state.userLocation.longitude, state.userLocation.latitude],
          end: [state.coords.longitude, state.coords.latitude]
        });
        
        const API_KEY = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjY3MjZjZDdkY2M3ZjQ1ODViNGM5MzU2YTFlODk2NWM4IiwiaCI6Im11cm11cjY0In0=';
        
        const response = await fetch(
          `https://api.openrouteservice.org/v2/directions/foot-walking?api_key=${API_KEY}&start=${state.userLocation.longitude},${state.userLocation.latitude}&end=${state.coords.longitude},${state.coords.latitude}`
        );
        
        if (!response.ok) {
          throw new Error(`OpenRouteService API error: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        
        if (data.features && data.features[0] && data.features[0].geometry && data.features[0].geometry.coordinates) {
          const coordinates = data.features[0].geometry.coordinates.map(coord => {
            // Validate coordinate array has at least 2 elements
            if (!coord || !Array.isArray(coord) || coord.length < 2) {
              console.warn('Invalid coordinate in route:', coord);
              return null;
            }
            return {
              latitude: coord[1],
              longitude: coord[0],
            };
          }).filter(coord => coord !== null); // Remove any null coordinates
          
          if (coordinates.length > 0) {
            console.log('🗺️ Successfully received route from OpenRouteService');
            setState(prev => ({ 
              ...prev, 
              routeCoordinates: coordinates
            }));
          } else {
            throw new Error('Empty coordinates array from OpenRouteService');
          }
        } else {
          throw new Error('Invalid response format from OpenRouteService');
        }
      } catch (error) {
        console.error('❌ OpenRouteService API error:', error.message);
        setState(prev => ({ ...prev, isNavigating: false }));
        Alert.alert(
          'Routing Error', 
          'Unable to calculate route using OpenRouteService. Please check your internet connection and try again.',
          [{ text: 'OK' }]
        );
      }

    } catch (error) {
      console.error('Error in getRoute:', {
        name: error.name,
        message: error.message,
        stack: error.stack
      });
      setState(prev => ({ ...prev, isNavigating: false }));
      Alert.alert('Error', 'Failed to calculate route. Please try again.');
    }
  }, [state.userLocation, state.coords]);

  const startNavigation = useCallback(() => {
    if (!state.coords) {
      Alert.alert('Error', 'Destination coordinates not available');
      return;
    }

    if (!state.userLocation) {
      Alert.alert('Error', 'Current location not available. Please wait for GPS to initialize.');
      return;
    }

    try {
      // Immediate response
      setState(prev => ({ ...prev, isNavigating: true }));
      getRoute();

      // Check if we've arrived immediately
      const distance = calculateDistance(
        state.userLocation.latitude,
        state.userLocation.longitude,
        state.coords.latitude,
        state.coords.longitude
      );
      
      if (distance <= 10) {
        Alert.alert('🎉 Destination Reached!', `You're already at ${destination.name}`);
        setState(prev => ({ ...prev, isNavigating: false }));
      }
    } catch (error) {
      console.error('Navigation start error:', error);
      Alert.alert('Error', 'Failed to start navigation. Please try again.');
    }
  }, [state.coords, state.userLocation, getRoute, calculateDistance, destination.name]);

  const stopNavigation = useCallback(() => {
    try {
      if (apiTimeout.current) {
        clearTimeout(apiTimeout.current);
        apiTimeout.current = null;
      }
      setState(prev => ({
        ...prev,
        isNavigating: false,
        routeCoordinates: []
      }));
    } catch (error) {
      console.error('Stop navigation error:', error);
    }
  }, []);

  // Enhanced cleanup on unmount and focus changes
  useEffect(() => {
    return () => {
      try {
        if (apiTimeout.current) {
          clearTimeout(apiTimeout.current);
          apiTimeout.current = null;
        }
      } catch (error) {
        console.error('Cleanup error:', error);
      }
    };
  }, []);

  // Additional cleanup when component loses focus
  useFocusEffect(
    useCallback(() => {
      return () => {
        // Cleanup when navigating away
        if (apiTimeout.current) {
          clearTimeout(apiTimeout.current);
          apiTimeout.current = null;
        }
      };
    }, [])
  );

  // Optimized render methods
  const getAccuracyColor = () => {
    if (!state.accuracy) return '#999';
    if (state.accuracy <= 5) return '#4CAF50';
    if (state.accuracy <= 15) return '#FFC107';
    return '#FF5722';
  };

  if (state.loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#1E90FF" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <TouchableOpacity 
        style={styles.closeButton} 
        onPress={() => navigation.goBack()}
      >
        <Ionicons name="close" size={28} color="#fff" />
      </TouchableOpacity>

      {Platform.OS !== 'web' ? (
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          region={state.region}
          showsUserLocation={true}
          followsUserLocation={false}
          showsMyLocationButton={true}
          minZoomLevel={14}
          maxZoomLevel={20}
          mapType={mapViewType}
          onRegionChangeComplete={(region) => setState(prev => ({ ...prev, region }))}
        >


          {state.coords && (
            <Marker
              coordinate={{
                latitude: state.coords.latitude,
                longitude: state.coords.longitude,
              }}
              title={showBuildingNames ? destination.name : undefined}
              description={showBuildingNames ? 'Your destination' : undefined}
              pinColor="red"
            />
          )}

          {state.routeCoordinates.length > 1 && (
            <>
              <Polyline
                coordinates={state.routeCoordinates}
                strokeColor="#FF0000"
                strokeWidth={4}
                lineDashPattern={state.isNavigating ? null : [10, 10]}
              />

            </>
          )}
        </MapView>
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f0f0f0' }}>
          <Text style={{ fontSize: 18, color: '#666', textAlign: 'center', marginBottom: 20 }}>
            🗺️ Map View
          </Text>
          <Text style={{ fontSize: 16, color: '#333', textAlign: 'center', marginBottom: 10 }}>
            Destination: {destination.name}
          </Text>
          <Text style={{ fontSize: 14, color: '#666', textAlign: 'center' }}>
            Maps are not available on web platform.{'\n'}
            Please use the mobile app for full navigation features.
          </Text>
        </View>
      )}

      {!state.isNavigating && state.coords && state.userLocation && (
        <TouchableOpacity
          style={styles.navigateButton}
          onPress={startNavigation}
          activeOpacity={0.8}
        >
          <Text style={styles.navigateButtonText}>Start Navigation</Text>
        </TouchableOpacity>
      )}

      {state.isNavigating && panelVisible && (
        <>
          <Animated.View 
            style={[
              styles.navigationInfo,
              {
                transform: panelPosition.getTranslateTransform(),
              }
            ]}
            {...panResponder.panHandlers}
          >
            <View style={styles.panelHeader}>
              <Text style={styles.navigationTitle}>🧭 Navigating to: {destination.name}</Text>
              <TouchableOpacity
                style={styles.hideButton}
                onPress={() => setPanelVisible(false)}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.navigationStats}>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Distance</Text>
                <Text style={styles.statValue}>
                  {state.distance ? `${state.distance}m` : 'Calculating...'}
                </Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>Speed</Text>
                <Text style={styles.statValue}>{state.speed} km/h</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statLabel}>GPS Accuracy</Text>
                <Text style={[styles.statValue, { color: getAccuracyColor() }]}>
                  ±{state.accuracy ? Math.round(state.accuracy) : '?'}m
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.stopButton}
              onPress={stopNavigation}
              activeOpacity={0.8}
            >
              <Text style={styles.stopButtonText}>Stop Navigation</Text>
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.realTimeStatus}>
            <Text style={styles.realTimeText}>🔴 LIVE GPS Tracking</Text>
          </View>
        </>
      )}

      {state.isNavigating && !panelVisible && (
        <TouchableOpacity
          style={styles.showPanelButton}
          onPress={() => setPanelVisible(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="information-circle" size={24} color="#fff" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 1000,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 20,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  navigateButton: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    zIndex: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  navigateButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  navigationInfo: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0,0,0,0.85)',
    padding: 16,
    borderRadius: 12,
    zIndex: 998,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 6,
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  hideButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  showPanelButton: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    backgroundColor: 'rgba(0,122,255,0.9)',
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  navigationTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  navigationStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  statItem: {
    alignItems: 'center',
    minWidth: 80,
  },
  statLabel: {
    color: '#AAA',
    fontSize: 12,
    marginBottom: 4,
  },
  statValue: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  stopButton: {
    backgroundColor: '#FF4444',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  stopButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 15,
  },
  realTimeStatus: {
    position: 'absolute',
    top: 90,
    left: 20,
    backgroundColor: 'rgba(255, 0, 0, 0.9)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    zIndex: 997,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 5,
  },
  realTimeText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 13,
  },
});