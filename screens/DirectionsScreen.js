// screens/DirectionsScreen.js
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  View, 
  TouchableOpacity, 
  StyleSheet, 
  ActivityIndicator,
  Alert,
  Text,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { fetchCoordinateByName } from '../api/coordinates';
import * as Location from 'expo-location';
import { MapView, Marker, Polyline } from '../components/MapComponents';

export default function DirectionsScreen({ route }) {
  const navigation = useNavigation();
  const { destination } = route.params;
  const mapRef = useRef(null);
  const apiTimeout = useRef(null);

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

  useFocusEffect(
  useCallback(() => {
    let isActive = true;
    
    const loadData = async () => {
      try {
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
        }
      }
    };

    loadData();
    return () => { isActive = false; };
  }, [destination.name])
);


  // Location handling with optimized updates
  useEffect(() => {
    let watcher;
    
    const startWatching = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;

        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.BestForNavigation,
        });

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
            timeInterval: 1000,
            distanceInterval: 1,
          },
          (newLocation) => {
            const { coords } = newLocation;
            setState(prev => {
              const distance = prev.coords ? calculateDistance(
                coords.latitude,
                coords.longitude,
                prev.coords.latitude,
                prev.coords.longitude
              ) : null;

              return {
                ...prev,
                userLocation: coords,
                accuracy: coords.accuracy,
                speed: coords.speed ? Math.round(coords.speed * 3.6) : 0,
                distance,
                ...(prev.isNavigating && {
                  region: {
                    ...prev.region,
                    latitude: coords.latitude,
                    longitude: coords.longitude,
                  }
                })
              };
            });
          }
        );

        return () => watcher?.remove();
      } catch (error) {
        console.log('Location error:', error);
      }
    };

    startWatching();
  }, [calculateDistance]);

  // Navigation functions with immediate feedback
  const getRoute = useCallback(async () => {
    if (!state.userLocation || !state.coords) return;

    // Immediate visual feedback
    setState(prev => ({
      ...prev,
      routeCoordinates: [
        { latitude: prev.userLocation.latitude, longitude: prev.userLocation.longitude },
        { latitude: prev.coords.latitude, longitude: prev.coords.longitude }
      ],
      isNavigating: true
    }));

    // Set timeout for API call
    apiTimeout.current = setTimeout(async () => {
      try {
        const API_KEY = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjY3MjZjZDdkY2M3ZjQ1ODViNGM5MzU2YTFlODk2NWM4IiwiaCI6Im11cm11cjY0In0=';
        const response = await fetch(
          `https://api.openrouteservice.org/v2/directions/foot-walking?api_key=${API_KEY}` +
          `&start=${state.userLocation.longitude},${state.userLocation.latitude}` +
          `&end=${state.coords.longitude},${state.coords.latitude}`
        );
        
        const data = await response.json();
        if (data.features?.[0]) {
          const coordinates = data.features[0].geometry.coordinates.map(coord => ({
            latitude: coord[1],
            longitude: coord[0],
          }));
          setState(prev => ({ ...prev, routeCoordinates: coordinates }));
        }
      } catch (error) {
        console.warn('Route error:', error);
      }
    }, 100); // Small delay to allow UI to update
  }, [state.userLocation, state.coords]);

  const startNavigation = useCallback(() => {
    if (!state.coords) {
      Alert.alert('Error', 'Destination coordinates not available');
      return;
    }

    // Immediate response
    setState(prev => ({ ...prev, isNavigating: true }));
    getRoute();

    // Check if we've arrived immediately
    if (state.userLocation && state.coords) {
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
    }
  }, [state.coords, state.userLocation, getRoute, calculateDistance, destination.name]);

  const stopNavigation = useCallback(() => {
    if (apiTimeout.current) {
      clearTimeout(apiTimeout.current);
      apiTimeout.current = null;
    }
    setState(prev => ({
      ...prev,
      isNavigating: false,
      routeCoordinates: []
    }));
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (apiTimeout.current) {
        clearTimeout(apiTimeout.current);
      }
    };
  }, []);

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
          followsUserLocation={state.isNavigating}
          showsMyLocationButton={true}
          minZoomLevel={14}
          maxZoomLevel={20}
          mapType="satellite"
          onRegionChangeComplete={(region) => setState(prev => ({ ...prev, region }))}
        >
          {state.coords && (
            <Marker
              coordinate={{
                latitude: state.coords.latitude,
                longitude: state.coords.longitude,
              }}
              title={destination.name}
              description="Your destination"
              pinColor="red"
            />
          )}

          {state.routeCoordinates.length > 1 && (
            <Polyline
              coordinates={state.routeCoordinates}
              strokeColor="#FF0000"
              strokeWidth={4}
              lineDashPattern={state.isNavigating ? null : [10, 10]}
            />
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

      {state.isNavigating && (
        <>
          <View style={styles.navigationInfo}>
            <Text style={styles.navigationTitle}>🧭 Navigating to: {destination.name}</Text>
            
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
          </View>

          <View style={styles.realTimeStatus}>
            <Text style={styles.realTimeText}>🔴 LIVE GPS Tracking</Text>
          </View>
        </>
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
  navigationTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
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