const BASE_URL = 'http://10.7.3.21:5000';

export const fetchCoordinateByName = async (name) => {
  const response = await fetch(`${BASE_URL}/api/coordinates?name=${encodeURIComponent(name)}`);
  if (!response.ok) {
    throw new Error('Failed to fetch coordinates');
  }
  return await response.json(); // Expecting { name, lat, lng }
};

// In coordinates.js
export const fetchAllCoordinates = async () => {
  const response = await fetch(`${BASE_URL}/api/coordinates`);
  if (!response.ok) {
    throw new Error('Failed to fetch all coordinates');
  }
  return await response.json(); // Expecting an array of buildings
};

