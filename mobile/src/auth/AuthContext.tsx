/**
 * Session state for the app.
 *
 * Holds the JWT + the current `Me` (id, role, profile). The token is persisted in
 * AsyncStorage so the session survives app restarts; on boot we rehydrate it,
 * prime the API client, and re-fetch `/users/me` to get the authoritative role.
 * A 401 from any request forces a clean logout.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { api, setAuthToken, setUnauthorizedHandler } from '../api/client';
import type { Me } from '../api/types';

const TOKEN_KEY = 'sparkmatch.token';

interface AuthState {
  /** true while rehydrating the persisted session on boot. */
  initializing: boolean;
  token: string | null;
  user: Me | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Re-fetch `/users/me` (e.g. after editing the profile). */
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [initializing, setInitializing] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<Me | null>(null);

  const logout = useCallback(async () => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
    await AsyncStorage.removeItem(TOKEN_KEY);
  }, []);

  const refresh = useCallback(async () => {
    const me = await api.me();
    setUser(me);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email.trim().toLowerCase(), password);
    setAuthToken(res.access_token);
    await AsyncStorage.setItem(TOKEN_KEY, res.access_token);
    const me = await api.me();
    setToken(res.access_token);
    setUser(me);
  }, []);

  // Force logout whenever the API client sees a 401.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void logout();
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Rehydrate persisted session on boot.
  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(TOKEN_KEY);
        if (stored) {
          setAuthToken(stored);
          const me = await api.me();
          setToken(stored);
          setUser(me);
        }
      } catch {
        await logout();
      } finally {
        setInitializing(false);
      }
    })();
  }, [logout]);

  const value = useMemo<AuthState>(
    () => ({ initializing, token, user, login, logout, refresh }),
    [initializing, token, user, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
