// api/imageLinks.js
const BASE_URL = 'http://10.7.3.21:5000'; // Replace with your local IP

// Fetch only building image URLs (and optionally names or IDs)
export const fetchBuildingImages = async (name) => {
  const response = await fetch(`${BASE_URL}/api/links?name=${encodeURIComponent(name)}`);
  if (!response.ok) {
    throw new Error('Failed to fetch building images');
  }
  return await response.json(); // Expecting [{ name, imageurl }, ...]
};
