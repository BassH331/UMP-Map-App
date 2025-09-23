import * as React from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, Dimensions, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Swiper from 'react-native-swiper'; // Install with: npm install react-native-swiper
import useBuildings from '../hooks/useBuildings';

const { width } = Dimensions.get('window');



export default function ExploreScreen() {
  const [expandedCards, setExpandedCards] = React.useState({});
  const { buildings, loading } = useBuildings();
  const navigation = useNavigation();

  // Define categories to filter buildings
  const categories = [
    {
      id: 1,
      title: 'RESEARCH BUILDING',
      keywords: ['research', 'lab', 'laboratory'],
      description: 'State-of-the-art research facilities for all departments with 24/7 access for authorized personnel.',
    },
    {
      id: 2,
      title: 'HOTEL',
      keywords: ['hotel', 'accommodation', 'guest'],
      description: 'Comfortable accommodations for visitors and guests with premium amenities and conference facilities.',
    },
    {
      id: 3,
      title: 'FARM',
      keywords: ['farm', 'agriculture', 'farming'],
      description: 'Agricultural research and sustainable farming practices across 50 acres of experimental fields.',
    },
    {
      id: 4,
      title: 'SPORTS FIELD',
      keywords: ['sport', 'field', 'stadium', 'gym', 'court'],
      description: 'Olympic-standard sports facilities for all athletes including track, field, and indoor courts.',
    },
  ];

  // Filter buildings for each category
  const getCategoryBuildings = (keywords) => {
    return buildings.filter((building) => {
      const name = building.name?.toLowerCase() || '';
      return keywords.some(keyword => name.includes(keyword.toLowerCase()));
    });
  };

  const toggleDescription = (id) => {
    setExpandedCards(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const getDirections = (category) => {
    const categoryBuildings = getCategoryBuildings(category.keywords);
    if (categoryBuildings.length > 0) {
      // Navigate to the first building found in this category
      navigation.navigate('Directions', {
        destination: { 
          name: categoryBuildings[0].name,
          ...categoryBuildings[0]
        },
      });
    } else {
      console.log(`No buildings found for ${category.title}`);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#f3682b" />
        <Text style={{ marginTop: 10, color: '#666' }}>Loading buildings...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>EXPLORE MORE:</Text>
      <View style={styles.gridContainer}>
        {categories.map((category) => {
          const categoryBuildings = getCategoryBuildings(category.keywords);
          const hasBuildings = categoryBuildings.length > 0;
          
          return (
            <View key={category.id} style={styles.card}>
              <View style={styles.sliderContainer}>
                <Swiper
                  style={styles.wrapper}
                  showsButtons={false}
                  showsPagination={true}
                  dotStyle={styles.dot}
                  activeDotStyle={styles.activeDot}
                  paginationStyle={styles.pagination}
                >
                  {/* Use first building's image if available, otherwise use placeholder */}
                  {hasBuildings && categoryBuildings[0].image ? (
                    <View style={styles.slide}>
                      <Image
                        source={{ uri: categoryBuildings[0].image }}
                        style={styles.cardImage}
                        resizeMode="cover"
                      />
                    </View>
                  ) : (
                    <View style={styles.slide}>
                      <View style={[styles.cardImage, styles.placeholderImage]}>
                        <Ionicons name="business" size={50} color="#ccc" />
                        <Text style={styles.placeholderText}>{category.title}</Text>
                      </View>
                    </View>
                  )}
                </Swiper>
              </View>
              
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>
                  {category.title} {hasBuildings && `(${categoryBuildings.length})`}
                </Text>
                
                {expandedCards[category.id] && (
                  <View>
                    <Text style={styles.descriptionText}>
                      {category.description}
                    </Text>
                    {hasBuildings && (
                      <View style={styles.buildingsList}>
                        <Text style={styles.buildingsHeader}>Available buildings:</Text>
                        {categoryBuildings.slice(0, 3).map((building, index) => (
                          <Text key={index} style={styles.buildingName}>
                            • {building.name}
                          </Text>
                        ))}
                        {categoryBuildings.length > 3 && (
                          <Text style={styles.moreBuildings}>
                            +{categoryBuildings.length - 3} more...
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                )}
                
                <View style={styles.buttonContainer}>
                  <TouchableOpacity 
                    style={styles.toggleButton}
                    onPress={() => toggleDescription(category.id)}
                  >
                    <Ionicons 
                      name={expandedCards[category.id] ? "chevron-up" : "chevron-down"} 
                      size={20} 
                      color="#3498db" 
                    />
                    <Text style={styles.toggleButtonText}>
                      {expandedCards[category.id] ? "Hide Details" : "View Details"}
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={[
                      styles.directionsButton, 
                      !hasBuildings && styles.disabledButton
                    ]}
                    onPress={() => hasBuildings && getDirections(category)}
                    disabled={!hasBuildings}
                  >
                    <Ionicons name="navigate" size={18} color="white" />
                    <Text style={styles.buttonText}>
                      {hasBuildings ? "Directions" : "Not Available"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    color: '#333',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    width: '100%',
    marginBottom: 20,
    backgroundColor: '#fff',
    borderRadius: 10,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  sliderContainer: {
    height: 200,
  },
  wrapper: {
    height: '100%',
  },
  slide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    marginTop: 10,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#999',
  },
  pagination: {
    bottom: 10,
  },
  dot: {
    backgroundColor: 'rgba(255,255,255,.5)',
    width: 8,
    height: 8,
    borderRadius: 4,
    margin: 3,
  },
  activeDot: {
    backgroundColor: '#fff',
    width: 8,
    height: 8,
    borderRadius: 4,
    margin: 3,
  },
  cardContent: {
    padding: 15,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  descriptionText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    lineHeight: 20,
  },
  buildingsList: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#f8f9fa',
    borderRadius: 5,
  },
  buildingsHeader: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  buildingName: {
    fontSize: 13,
    color: '#555',
    marginBottom: 2,
  },
  moreBuildings: {
    fontSize: 13,
    color: '#888',
    fontStyle: 'italic',
    marginTop: 3,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#3498db',
    flex: 1,
    marginRight: 8,
  },
  toggleButtonText: {
    color: '#3498db',
    marginLeft: 5,
    fontWeight: '600',
  },
  directionsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2ecc71',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 5,
    flex: 1,
  },
  disabledButton: {
    backgroundColor: '#95a5a6',
  },
  buttonText: {
    color: 'white',
    marginLeft: 5,
    fontWeight: '600',
  },
});