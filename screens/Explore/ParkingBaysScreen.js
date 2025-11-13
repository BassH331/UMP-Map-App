import React, { useState } from 'react';
import { ScrollView, ActivityIndicator, View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import BuildingCard from '../../components/BuildingCard'; // Adjust if needed
import useBuildings from '../../hooks/useBuildings';

export default function ParkingBaysScreen() {
  const [expandedCardId, setExpandedCardId] = useState(null);
  const { buildings, loading } = useBuildings();

  const navigation = useNavigation();

  // Filter based on keywords in the name
  const parkingBuildings = buildings.filter((b) => {
    const name = b.name?.toLowerCase() || '';
    return (
      name.includes('park') ||
      name.includes('parking') ||
      name.includes('bay') ||
      name.includes('lot') ||
      name.includes('parkinglot') ||
      name.includes('car park')||
      name.includes('Packing Next to MultiPurpose')
    );
  });


  const handleNavigate = (building) => {
    navigation.navigate('Directions', {
      destination: {
        name: building.name,
        latitude: building.latitude,
        longitude: building.longitude,
        ...building,
      },
    });
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 40 }}>
        <ActivityIndicator size="large" color="#f3682b" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 20 }}>
      {parkingBuildings.length > 0 ? (
        parkingBuildings.map((item) => (
          <BuildingCard
            key={item._id}
            item={item}
            isExpanded={expandedCardId === item._id}
            onToggleExpand={() =>
              setExpandedCardId(expandedCardId === item._id ? null : item._id)
            }
            onNavigate={() => handleNavigate(item)}
          />
        ))
      ) : (
        <Text style={{ textAlign: 'center', marginTop: 30, color: '#666' }}>
          No parking bays found.
        </Text>
      )}
    </ScrollView>
  );
}
