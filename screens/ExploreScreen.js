import * as React from 'react';
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Swiper from 'react-native-swiper'; // Install with: npm install react-native-swiper

const { width } = Dimensions.get('window');

const serviceData = [
  {
    id: 1,
    title: 'RESEARCH BUILDING',
    images: [
      'https://th.bing.com/th/id/R.1952828c9802c58943485dc1f772f49f?rik=E6t5ZFvHflHAFw&pid=ImgRaw&r=0',
      'https://images.unsplash.com/photo-1563986768609-322da13575f3?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60',
      'https://images.unsplash.com/photo-1532094349884-543bc11b234d?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60'
    ],
    description: 'State-of-the-art research facilities for all departments with 24/7 access for authorized personnel.',
  },
  {
    id: 2,
    title: 'HOTEL',
    images: [
      'https://th.bing.com/th/id/R.1952828c9802c58943485dc1f772f49f?rik=E6t5ZFvHflHAFw&pid=ImgRaw&r=0',
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60',
      'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60'
    ],
    description: 'Comfortable accommodations for visitors and guests with premium amenities and conference facilities.',
  },
  {
    id: 3,
    title: 'FARM',
    images: [
      'https://th.bing.com/th/id/R.1952828c9802c58943485dc1f772f49f?rik=E6t5ZFvHflHAFw&pid=ImgRaw&r=0',
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60',
      'https://images.unsplash.com/photo-1500595046743-cd271d694d30?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60'
    ],
    description: 'Agricultural research and sustainable farming practices across 50 acres of experimental fields.',
  },
  {
    id: 4,
    title: 'SPORTS FIELD',
    images: [
      'https://th.bing.com/th/id/R.1952828c9802c58943485dc1f772f49f?rik=E6t5ZFvHflHAFw&pid=ImgRaw&r=0',
      'https://images.unsplash.com/photo-1543357486-c250b47c20ef?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60',
      'https://images.unsplash.com/photo-1547347298-4074fc3086f0?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60'
    ],
    description: 'Olympic-standard sports facilities for all athletes including track, field, and indoor courts.',
  },
];

export default function HomeScreen() {
  const [expandedCards, setExpandedCards] = React.useState({});

  const toggleDescription = (id) => {
    setExpandedCards(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const getDirections = (service) => {
    console.log(`Getting directions to ${service.title}`);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.header}>EXPLORE MORE:</Text>
      <View style={styles.gridContainer}>
        {serviceData.map((service) => (
          <View key={service.id} style={styles.card}>
            <View style={styles.sliderContainer}>
              <Swiper
                style={styles.wrapper}
                showsButtons={false}
                showsPagination={true}
                dotStyle={styles.dot}
                activeDotStyle={styles.activeDot}
                paginationStyle={styles.pagination}
              >
                {service.images.map((imageUri, index) => (
                  <View key={index} style={styles.slide}>
                    <Image
                      source={{ uri: imageUri }}
                      style={styles.cardImage}
                      resizeMode="cover"
                    />
                  </View>
                ))}
              </Swiper>
            </View>
            
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle}>{service.title}</Text>
              
              {expandedCards[service.id] && (
                <Text style={styles.descriptionText}>
                  {service.description}
                </Text>
              )}
              
              <View style={styles.buttonContainer}>
                <TouchableOpacity 
                  style={styles.toggleButton}
                  onPress={() => toggleDescription(service.id)}
                >
                  <Ionicons 
                    name={expandedCards[service.id] ? "chevron-up" : "chevron-down"} 
                    size={20} 
                    color="#3498db" 
                  />
                  <Text style={styles.toggleButtonText}>
                    {expandedCards[service.id] ? "Hide Details" : "View Details"}
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.directionsButton}
                  onPress={() => getDirections(service)}
                >
                  <Ionicons name="navigate" size={18} color="white" />
                  <Text style={styles.buttonText}>Directions</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}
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
  buttonText: {
    color: 'white',
    marginLeft: 5,
    fontWeight: '600',
  },
});