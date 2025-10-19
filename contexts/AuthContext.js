import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:3001';

const isWeb = Platform.OS === 'web';
const storage = {
  get: async (key) => {
    if (isWeb) return Promise.resolve(localStorage.getItem(key));
    return SecureStore.getItemAsync(key);
  },
  set: async (key, value) => {
    if (isWeb) { localStorage.setItem(key, value); return; }
    await SecureStore.setItemAsync(key, value);
  },
  remove: async (key) => {
    if (isWeb) { localStorage.removeItem(key); return; }
    await SecureStore.deleteItemAsync(key);
  },
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const restore = async () => {
      try {
        const savedToken = await storage.get('auth_token');
        if (savedToken) {
          setToken(savedToken);
          // Attempt to fetch profile, but don't block app if it fails
          try {
            const res = await fetch(`${API_BASE_URL}/api/me`, {
              headers: { Authorization: `Bearer ${savedToken}` },
            });
            if (res.ok) {
              const data = await res.json();
              setUser(data.user);
            }
          } catch (_e) {
            // ignore network errors in restore
          }
        }
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);

  const login = async (email, password) => {
    setError(null);
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      const msg = data?.error || 'Login failed';
      setError(msg);
      throw new Error(msg);
    }
    setToken(data.token);
    setUser(data.user);
-    await SecureStore.setItemAsync('auth_token', data.token);
+    await storage.set('auth_token', data.token);
  };

  const register = async (email, password, name) => {
    setError(null);
    const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name }),
    });
    const data = await res.json();
    if (!res.ok) {
      const msg = data?.error || 'Registration failed';
      setError(msg);
      throw new Error(msg);
    }
    setToken(data.token);
    setUser(data.user);
-    await SecureStore.setItemAsync('auth_token', data.token);
+    await storage.set('auth_token', data.token);
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    setError(null);
-    await SecureStore.deleteItemAsync('auth_token');
+    await storage.remove('auth_token');
  };

  const value = useMemo(
    () => ({ user, token, loading, error, login, register, logout }),
    [user, token, loading, error]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}