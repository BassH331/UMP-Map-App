const BASE_URL = 'https://campus-api-cuut.vercel.app';

export const fetchCoordinateByName = async (name) => {
  const response = await fetch(`${BASE_URL}/api/coordinates?name=${encodeURIComponent(name)}`);
  if (!response.ok) {
    if (response.status === 404) {
      return null; // Not found, but not an error
    }
    throw new Error('Failed to fetch coordinates');
  }
  return await response.json(); // { name, latitude, longitude }
};


// In coordinates.js
export const fetchAllCoordinates = async () => {
  const response = await fetch(`${BASE_URL}/api/coordinates`);
  if (!response.ok) {
    throw new Error('Failed to fetch all coordinates');
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [data]; // wrap single object in an array
};


