// hooks/useBuildings.js
import { useEffect, useState } from 'react';
import { fetchAllBuildings } from '../api/buildings';

let cachedBuildings = [];
let loadedAt = 0;

export default function useBuildings() {
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const fresh = cachedBuildings.length && (Date.now() - loadedAt) < 10 * 60 * 1000;
    if (fresh) {
      setBuildings(cachedBuildings);
      setLoading(false);
      return;
    }
    fetchAllBuildings()
      .then((data) => {
        if (cancelled) return;
        cachedBuildings = Array.isArray(data) ? data : [];
        loadedAt = Date.now();
        setBuildings(cachedBuildings);
      })
      .catch((err) => {
        console.error('Error fetching buildings:', err);
        setBuildings([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  return { buildings, loading };
}
