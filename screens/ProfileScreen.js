import { SafeAreaView } from 'react-native';
import React, { useState } from 'react';
import { View, Text, Image, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import ump_logo from '../assets/ump_logo.png'

// Import the images (place them in the assets folder)
import businessImage from '../assets/profile_p.png';

const ProfileScreen = () => {
  const [userData, setUserData] = useState({
    name: '',
    email: '',
    password: '',
  });

  const handleInputChange = (field, value) => {
    setUserData({ ...userData, [field]: value });
  };

  const handleSave = () => {
    if (!userData.name || !userData.email || !userData.password) {
      Alert.alert('Error', 'Please fill in all fields.');
      return;
    }
    console.log('Saved User Data:', userData);
    Alert.alert('Success', 'Profile saved successfully!'); // Placeholder for actual save logic
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}> Edit Profile</Text>
        <Image
          source={ump_logo} // Use the imported Ump Log.jpeg
          style={styles.logo}
        />
      </View>
      <View style={styles.profileContainer}>
        <Image
          source={businessImage} // Use the imported business.jpg
          style={styles.profileImage}
        />
        <Text style={styles.profileName}>{userData.name || '[Enter Name]'}</Text>
      </View>
      <View style={styles.inputContainer}>
        <View style={styles.inputRow}>
          <View style={styles.inputGroup}>
            <Image
              source={{ uri: 'https://img.icons8.com/ios-filled/50/000000/user.png' }} // Replace with actual icon URL
              style={styles.icon}
            />
            <TextInput
              style={styles.inputBox}
              placeholder="Enter your name"
              value={userData.name}
              onChangeText={(text) => handleInputChange('name', text)}
              editable={true}
            />
          </View>
        </View>
        <View style={styles.inputRow}>
          <View style={styles.inputGroup}>
            <Image
              source={{ uri: 'https://img.icons8.com/ios-filled/50/000000/email.png' }} // Replace with actual icon URL
              style={styles.icon}
            />
            <TextInput
              style={styles.inputBox}
              placeholder="Enter your email"
              value={userData.email}
              onChangeText={(text) => handleInputChange('email', text)}
              editable={true}
              keyboardType="email-address"
            />
          </View>
        </View>
        <View style={styles.inputRow}>
          <View style={styles.inputGroup}>
            <Image
              source={{ uri: 'https://img.icons8.com/ios-filled/50/000000/lock.png' }} // Replace with actual icon URL
              style={styles.icon}
            />
            <TextInput
              style={styles.inputBox}
              placeholder="Enter your password"
              value={userData.password}
              onChangeText={(text) => handleInputChange('password', text)}
              editable={true}
              secureTextEntry={true}
            />
          </View>
        </View>
      </View>
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={handleSave}>
          <Text style={styles.buttonText}>Save</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button}>
          <Text style={styles.buttonText}>Forgot Password</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.footer}>
        <Text style={styles.footerText}>Long Press with two fingers to activate the Prototype menu</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 20 },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center', 
    marginBottom: 20,
    marginTop: 20, // Pushes the header down a bit
    position: 'relative', // For absolute positioning of the logo
    height: 60, // Ensure enough space for the logo
  },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#ff6200' },
  logo: { 
    position: 'absolute', 
    top: 10, 
    right: 0, 
    width: 40, 
    height: 40 
  },
  profileContainer: { alignItems: 'center', marginBottom: 20 },
  profileImage: { width: 100, height: 100, borderRadius: 50 },
  profileName: { fontSize: 18, color: '#ff6200', marginTop: 10 },
  inputContainer: { marginBottom: 20 },
  inputRow: { flexDirection: 'column', alignItems: 'stretch', marginBottom: 15 }, // Changed to column layout
  inputGroup: { flexDirection: 'row', alignItems: 'center', marginRight: 10 },
  icon: { width: 20, height: 20, marginRight: 10 },
  inputBox: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#ff6200',
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#f9f9f9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3, // For Android shadow
  },
  buttonContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: 10,
  },
  button: {
    backgroundColor: '#ff6200',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    width: 200,
    marginBottom: 10,
  },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  footer: { alignItems: 'center', marginTop: 20 },
  footerText: { 
    color: '#FFF', 
    fontSize: 12,
    backgroundColor: '#000000', // Added background color
    padding: 5,
    borderRadius: 5,
  },
});

export default ProfileScreen;