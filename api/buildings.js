// api/buildings.js
const BASE_URL = 'https://campus-api-cuut.vercel.app'; // Replace with your local IP

export const fetchAllBuildings = async () => {
  const response = await fetch(`${BASE_URL}/api/buildings`);
  if (!response.ok) {
    throw new Error('Failed to fetch buildings');
  }
  return await response.json();
};