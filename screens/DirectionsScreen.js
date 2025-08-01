// screens/DirectionsScreen.js
import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import WebView from 'react-native-webview';
import { useNavigation } from '@react-navigation/native';
import { fetchCoordinateByName } from '../api/coordinates'; // ✅ correct import

export default function DirectionsScreen({ route }) {
  const navigation = useNavigation();
  const { destination } = route.params;

  const [coords, setCoords] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCoords = async () => {
      try {
        const coords = await fetchCoordinateByName(destination.name);
        setCoords(coords || null); // ✅ fix here
      } catch (err) {
        console.error('Failed to load coordinates:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCoords();
  }, [destination.name]);

  const generateGoogleMapHtml = () => {
    if (!coords) {
      return `<h3>Location not found for "${destination.name}"</h3>`;
    }

    const { latitude, longitude } = coords;

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style> html, body { margin: 0; padding: 0; height: 100%; } iframe { width: 100%; height: 100%; border: 0; } </style>
        </head>
        <body>
          <iframe
            loading="lazy"
            allowfullscreen
            src="https://www.google.com/maps?q=${latitude},${longitude}&hl=en&z=17&output=embed"
          ></iframe>
        </body>
      </html>
    `;
  };

  return (
    <View style={{ flex: 1 }}>
      <TouchableOpacity style={styles.closeButton} onPress={() => navigation.goBack()}>
        <Ionicons name="close" size={28} color="#fff" />
      </TouchableOpacity>

      {loading ? (
        <ActivityIndicator size="large" color="#1E90FF" style={{ marginTop: 100 }} />
      ) : (
        <WebView
          originWhitelist={['*']}
          source={{ html: generateGoogleMapHtml() }}
          style={{ flex: 1 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 999,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 25,
    padding: 8,
  },
});
