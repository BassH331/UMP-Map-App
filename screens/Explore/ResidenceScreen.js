import React, { useState } from 'react';
import { ScrollView, ActivityIndicator, View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import BuildingCard from '../../components/BuildingCard'; // Adjust if needed
import useBuildings from '../../hooks/useBuildings';

export default function ResidenceScreen() {
  const [expandedCardId, setExpandedCardId] = useState(null);
  const { buildings, loading } = useBuildings();

  const navigation = useNavigation();

  // Filter based on keywords in the name
  const foodBuildings = buildings.filter((b) => {
  const name = b.name?.toLowerCase() || '';
  return (
    name.includes('res') ||
    name.includes('rooms') ||
    name.includes('letaba') ||
    name.includes('13') ||
    name.includes('block') ||
    name.includes('female') ||
    name.includes('loskop') ||
    name.includes('de kaap')
  );
});


  const handleNavigate = (buildingName) => {
    navigation.navigate('Directions', {
      destination: { name: buildingName },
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
      {foodBuildings.length > 0 ? (
        foodBuildings.map((item) => (
          <BuildingCard
            key={item._id}
            item={item}
            isExpanded={expandedCardId === item._id}
            onToggleExpand={() =>
              setExpandedCardId(expandedCardId === item._id ? null : item._id)
            }
            onNavigate={() => handleNavigate(item.name)} // ✅ Pass to DirectionsScreen
          />
        ))
      ) : (
        <Text style={{ textAlign: 'center', marginTop: 30, color: '#666' }}>
          No residences buildings found.
        </Text>
      )}
    </ScrollView>
  );
}
