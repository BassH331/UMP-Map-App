// api/imageLinks.js
const BASE_URL = 'https://campus-api-cuut.vercel.app'; // Replace with your local IP

// Fetch only building image URLs (and optionally names or IDs)
export const fetchBuildingImages = async (name) => {
  const response = await fetch(`${BASE_URL}/api/links?name=${encodeURIComponent(name)}`);
  if (!response.ok) {
    throw new Error('Failed to fetch building images');
  }
  return await response.json(); // Expecting [{ name, imageurl }, ...]
};
