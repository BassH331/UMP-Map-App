import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Animated,
  Platform,
  useWindowDimensions,
  Text,
  PanResponder,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import WebView from 'react-native-webview';
import { Button } from '@rneui/base';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getSearchText, subscribeToSearch } from '../utils/searchStore';
import BuildingCard from '../Campus_img/BuildingCard';
import useBuildings from '../hooks/useBuildings';

export default function HomeScreen() {

const panY = useRef(new Animated.Value(0)).current;
const translateY = panY; // Use panY directly

const [isSheetExpanded, setIsSheetExpanded] = useState(false); // Add this at top

const panResponder = useRef(
  PanResponder.create({
    onMoveShouldSetPanResponder: (_, gestureState) => {
      return Math.abs(gestureState.dy) > 10;
    },
    onPanResponderMove: Animated.event(
      [null, { dy: panY }],
      { useNativeDriver: false }
    ),
    onPanResponderRelease: (_, gestureState) => {
      if (gestureState.dy > 100) {
        // Swipe down – collapse sheet
        Animated.timing(panY, {
          toValue: 300,
          duration: 300,
          useNativeDriver: false,
        }).start(() => setIsSheetExpanded(false));
      } else {
        // Swipe up – expand sheet
        Animated.timing(panY, {
          toValue: 0,
          duration: 300,
          useNativeDriver: false,
        }).start(() => setIsSheetExpanded(true));
      }
    },
  })
).current;


  const [expandedCardId, setExpandedCardId] = useState(null);
  const [expandedCardIds, setExpandedCardIds] = useState([]);

  const [searchText, setSearchText] = React.useState(getSearchText());

  React.useEffect(() => {
    const unsubscribe = subscribeToSearch(setSearchText);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
  if (searchText.length > 0) {
    // Expand all cards when searching and show the bottom sheet
    setExpandedCardIds(filteredBuildings.map(b => b.id));
    // Expand the bottom sheet
    Animated.timing(panY, {
      toValue: 0,
      duration: 300,
      useNativeDriver: false,
    }).start(() => setIsSheetExpanded(true));
  } else {
    // Collapse all cards and hide the bottom sheet when search is empty
    setExpandedCardIds([]);
    // Collapse the bottom sheet
    Animated.timing(panY, {
      toValue: 300,
      duration: 300,
      useNativeDriver: false,
    }).start(() => setIsSheetExpanded(false));
  }
}, [searchText, filteredBuildings]); // Add filteredBuildings to dependencies

  const { buildings, loading } = useBuildings();

  const filteredBuildings = buildings.filter((b) =>
    b.name.toLowerCase().includes(searchText.toLowerCase())
  );

  const { width: screenWidth } = useWindowDimensions(); // Get the current screen width

  //Define how the suggestion box should change accroding to the size of the screen
  if (screenWidth < 400) {
    // Small screens (e.g., iPhone SE, older Android phones)
    boxWidth = '95%'; // Take up 95% of the screen width
  } else if (screenWidth >= 400 && screenWidth < 768) {
    // Normal/medium screens (e.g., most iPhones, standard Android phones)
    boxWidth = '90%'; // Take up 90% of the screen width
  } else if (screenWidth >= 768 && screenWidth < 1024) {
    // Tablet-like screens (e.g., smaller iPads, larger Android tablets)
    boxWidth = '70%'; // Take up 70%
  } else {
    // Large screens (e.g., larger iPads, foldable devices unfolded, web view on desktop)
    boxWidth = 600; // You can also set a fixed maximum width for very large screens
                     // Or '50%' if you want it to scale more
  }

  const textColor = Platform.OS === 'ios' ? 'white' : '#f3682b';
  const shakeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const shake = () => {
      Animated.sequence([
        Animated.timing(shakeAnim, {
          toValue: 5,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: -5,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 0,
          duration: 50,
          useNativeDriver: true,
        }),
      ]).start();
    };

    // Call `shake()` every 3 seconds
    const interval = setInterval(shake, 3000); // ⬅️ Change this for different intervals

    return () => clearInterval(interval); // Clean up on unmount
  }, []);

  const navigation = useNavigation();

  // HTML for Leaflet map
  const mapHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Map</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <style>
          #map { height: 100%; width: 100%; }
          html, body { margin: 0; padding: 0; height: 100%; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <script>
          var map = L.map('map').setView([-26.2041, 28.0473], 13); // Johannesburg
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          }).addTo(map);
        </script>
      </body>
    </html>
  `;

  return (
    <View style={styles.container}>
    
      <ScrollView
        horizontal={true}
        showsHorizontalScrollIndicator={false}
        style={styles.scrollView}>
        <View style={[styles.suggestionBox, { minWidth: screenWidth }]}>
          <View style={[styles.buttonContainer, { marginHorizontal: 15}]}>
            <Button
              onPress={() => navigation.navigate('Food')}
              title="Food"
              color={textColor}
              ViewComponent={LinearGradient} // Don't forget this!
              linearGradientProps={{
                colors: ["darkblue", "turquoise"],
                start: { x: 0.5, y: 0.5 },
                end: { x: 1, y: 0.5 },
              }}
              Linear Gradient
            >
              <Ionicons name="fast-food-outline" size={24} color="white" paddingHorizontal={5}/>Food
            </Button>
          </View>
          <View style={[styles.buttonContainer, { marginHorizontal: 15}]}>
            <Button
              onPress={() => navigation.navigate('Admin')}
              title="Admin"
              color={textColor}
              ViewComponent={LinearGradient} // Don't forget this!
              linearGradientProps={{
                colors: ["darkblue", "turquoise"],
                start: { x: 0.5, y: 0.5 },
                end: { x: 1, y: 0.5 },
              }}
              Linear Gradient
            >
              <Ionicons name="business-outline" size={24} color="white" paddingHorizontal={5}/>Admin
            </Button>
          </View>
          <View style={[styles.buttonContainer, { marginHorizontal: 15 }]}>
            <Button
              onPress={() => navigation.navigate('Education')}
              title="Lecture Halls"
              color={textColor}
              ViewComponent={LinearGradient} // Don't forget this!
              linearGradientProps={{
                colors: ["darkblue", "turquoise"],
                start: { x: 0.5, y: 0.5 },
                end: { x: 1, y: 0.5 },
              }}
              Linear Gradient
            >
              <Ionicons name="book-outline" size={24} color="white" paddingHorizontal={5}/>Lecture Venues
            </Button>
          </View>
          <View style={[styles.buttonContainer, { marginHorizontal: 15 }]}>
            <Button
              onPress={() => navigation.navigate('Education')}
              title="Libraries"
              color={textColor}
              ViewComponent={LinearGradient} // Don't forget this!
              linearGradientProps={{
                colors: ["darkblue", "turquoise"],
                start: { x: 0.5, y: 0.5 },
                end: { x: 1, y: 0.5 },
              }}
              Linear Gradient
            >
              <Ionicons name="library-outline" size={24} color="white" paddingHorizontal={5}/>Libraries
            </Button>
          </View>
          <View style={[styles.buttonContainer, { marginHorizontal: 15 }]}>
            <Button
              onPress={() => navigation.navigate('Education')}
              title="Computer Labs"
              color={textColor}
              ViewComponent={LinearGradient} // Don't forget this!
              linearGradientProps={{
                colors: ["darkblue", "turquoise"],
                start: { x: 0.5, y: 0.5 },
                end: { x: 1, y: 0.5 },
              }}
              Linear Gradient
            >
              <Ionicons name="desktop-outline" size={24} color="white" paddingHorizontal={5}/       >Computer Labs
            </Button>
          </View>
          <View style={[styles.buttonContainer, { marginHorizontal: 15 }]}>
            <Button
              onPress={() => navigation.navigate('Education')}
              title="Parking"
              color={textColor}
              ViewComponent={LinearGradient} // Don't forget this!
              linearGradientProps={{
                colors: ["darkblue", "turquoise"],
                start: { x: 0.5, y: 0.5 },
                end: { x: 1, y: 0.5 },
              }}
              Linear Gradient
            >
              <Ionicons name="car-sport-outline" size={24} color="white" paddingHorizontal={5}/>Parking
            </Button>
          </View>
          <View style={[styles.buttonContainer, { marginHorizontal: 15 }]}>
            <Button
              onPress={() => navigation.navigate('Education')}
              title="Residencies"
              color={textColor}
              ViewComponent={LinearGradient} // Don't forget this!
              linearGradientProps={{
                colors: ["darkblue", "turquoise"],
                start: { x: 0.5, y: 0.5 },
                end: { x: 1, y: 0.5 },
              }}
              Linear Gradient
            >
              <Ionicons name="home-outline" size={24} color="white" paddingHorizontal={5}/>Residencies
            </Button>
          </View>
          <View style={[styles.buttonContainer, { marginHorizontal: 15 }]}>
            <Button
              onPress={() => navigation.navigate('Education')}
              title="Residencies"
              color={textColor}
              ViewComponent={LinearGradient} // Don't forget this!
              linearGradientProps={{
                colors: ["darkblue", "turquoise"],
                start: { x: 0.5, y: 0.5 },
                end: { x: 1, y: 0.5 },
              }}
              Linear Gradient
            >
              <Ionicons name="walk-outline" size={24} color="white" paddingHorizontal={5}/>Toilets
            </Button>
          </View>
          <View style={[styles.buttonContainer, { marginHorizontal: 15 }]}>
          </View>
        </View>
      </ScrollView>
      <View style={styles.mapContainer}>
        <WebView
          originWhitelist={['*']}
          source={{ html: mapHtml }}
          style={styles.webView}
        />
        {/* Location Image 
        <Animated.View
          style={[
            styles.locationImageContainer,
            {
              transform: [
                { translateX: -15 },
                { translateY: -15 },
                { translateX: shakeAnim },
              ],
            },
          ]}>
          <TouchableOpacity>
            <Image
              source={require('../assets/location.png')}
              style={styles.locationImage}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </Animated.View>*/}
      </View>
      <Animated.View
  style={[
    styles.bottomSheet,
    {
      transform: [{ translateY }],
    },
  ]}
  {...panResponder.panHandlers}
><TouchableOpacity
  onPress={() => {
    if (isSheetExpanded) {
      // Collapse sheet
      Animated.timing(panY, {
        toValue: 300,
        duration: 300,
        useNativeDriver: false,
      }).start(() => setIsSheetExpanded(false));
    } else {
      // Expand sheet
      Animated.timing(panY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: false,
      }).start(() => setIsSheetExpanded(true));
    }
  }}
  style={styles.sheetHeaderTouchable}
>
  <Text style={styles.sheetHeader}>Search Results</Text>
</TouchableOpacity>
<TouchableOpacity
  onPress={() => {
    if (isSheetExpanded) {
      // Collapse sheet
      Animated.timing(panY, {
        toValue: 300,
        duration: 300,
        useNativeDriver: false,
      }).start(() => setIsSheetExpanded(false));
    } else {
      // Expand sheet
      Animated.timing(panY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: false,
      }).start(() => setIsSheetExpanded(true));
    }
  }}
  style={styles.arrowTouchable}
>
  
  <Ionicons
    name={isSheetExpanded ? 'chevron-down-outline' : 'chevron-up-outline'}
    size={28}
    color="#999"
    style={styles.arrowIcon}
  />
</TouchableOpacity>

  
      {searchText.length > 0 && (
  

<ScrollView contentContainerStyle={styles.cardContainer}>
    {filteredBuildings.length > 0 ? (
      filteredBuildings.map((item) => {
        const isExpanded = expandedCardIds.includes(item.id);


        return (
          <BuildingCard
            key={item.id || item.name}
            item={item}
            isExpanded={expandedCardIds.includes(item.id)}
            onToggleExpand={() => {
              if (expandedCardIds.includes(item.id)) {
                setExpandedCardIds((prev) => prev.filter((id) => id !== item.id));
              } else {
                setExpandedCardIds((prev) => [...prev, item.id]);
              }
            }}
          />

        );
      })
    ) : (
      <Text style={styles.noResult}>No results for "{searchText}"</Text>
    )}
  </ScrollView>
  


)}</Animated.View>
      
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  suggestionBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
    paddingVertical: 10,
    padding: 10,
    maxWidth: 1900
  },
  buttonContainer: {
    flexDirection: 'row',
    elevation: 10
  },
  scrollView: {
    flexGrow: 0,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  webView: {
    flex: 1,
    height: 300, // Adjust height as needed
  },
  locationImageContainer: {
    position: 'absolute',
    top: '80%',
    left: '80%',
    transform: [{ translateX: -15 }, { translateY: -15 }], // Center the image
  },
  locationImage: {
    width: 60,
    height: 60,
    elevation: 10,
  },
  cardContainer: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  image: {
    width: '100%',
    height: 180,
    resizeMode: 'cover',
  },
  cardContent: {
    padding: 12,
  },
  buildingName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#003366',
    marginBottom: 4,
  },
  buildingType: {
    fontSize: 14,
    color: '#666',
    marginBottom: 6,
  },
  buildingDistance: {
    fontSize: 13,
    color: '#1E90FF',
    marginBottom: 10,
  },
  navigateButton: {
    backgroundColor: '#1E90FF',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  navigateButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  noResult: {
    marginTop: 20,
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
  },
  expandedContent: {
  marginTop: 10,
  padding: 10,
  backgroundColor: '#F0F8FF',
  borderRadius: 8,
},

detailText: {
  fontSize: 13,
  color: '#333',
  marginBottom: 4,
},

buttonRow: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  marginTop: 12,
},

viewButton: {
  backgroundColor: '#E6F0FA',
  paddingVertical: 10,
  paddingHorizontal: 20,
  borderRadius: 10,
},

viewButtonText: {
  color: '#1E90FF',
  fontWeight: '600',
},

navigateButton: {
  backgroundColor: '#1E90FF',
  paddingVertical: 10,
  paddingHorizontal: 20,
  borderRadius: 10,
},

navigateButtonText: {
  color: '#fff',
  fontWeight: '600',
},
bottomSheet: {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  top: '35%', // Initial height
  backgroundColor: 'white',
  borderTopLeftRadius: 20,
  borderTopRightRadius: 20,
  paddingTop: 10,
  elevation: 12,
  shadowColor: '#000',
  shadowOffset: { width: 0, height: -3 },
  shadowOpacity: 0.1,
  shadowRadius: 6,
},

dragHandle: {
  width: 60,
  height: 6,
  borderRadius: 3,
  backgroundColor: '#ccc',
  alignSelf: 'center',
  marginBottom: 8,
},
arrowTouchable: {
    alignSelf: 'center',      // Center horizontally inside the bottom sheet
    padding: 10,              // Make the touch area bigger for easier tapping
    marginBottom: 8,          // Some space below the arrow
    backgroundColor: '#f0f0f0', // Light background so the arrow stands out (optional)
    borderRadius: 20,         // Rounded edges to look like a pill shape
    width: 50,                // Width to create a visible tappable area
    height: 40,               // Height for comfortable tap target
    justifyContent: 'center', // Center the icon vertically
    shadowColor: '#000',      // Add subtle shadow for depth (optional)
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,             // For Android shadow
  },

  arrowIcon: {
    alignSelf: 'center',
  },
  sheetHeader: {
  fontSize: 20,
  fontWeight: '700',
  color: '#003366',
  textAlign: 'center',
  marginBottom: 8,
  marginTop: -5,
  letterSpacing: 0.5,
},
sheetHeaderTouchable: {
  paddingVertical: 10,
  alignItems: 'center',
}
});