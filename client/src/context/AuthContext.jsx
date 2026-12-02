import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authApi, usersApi } from '../api/endpoints';
import { setAccessToken, setUnauthorizedHandler } from '../api/axiosClient';

const AuthContext = createContext(null);

const ROLE_RANK = { VET_EXPERT: 1, ADMIN: 2 };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    try {
      const { data } = await usersApi.me();
      setUser(data);
      return data;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null));
    (async () => {
      try {
        const { data } = await authApi.refresh();
        setAccessToken(data.access_token);
        await loadProfile();
      } catch {
        setAccessToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [loadProfile]);

  const applySession = useCallback(
    async (data) => {
      setAccessToken(data.access_token);
      await loadProfile();
    },
    [loadProfile]
  );

  const login = useCallback(
    async (mobile_number, password) => {
      const { data } = await authApi.login({ mobile_number, password });
      await applySession(data);
      return data;
    },
    [applySession]
  );

  const register = useCallback(
    async (payload) => {
      const { data } = await authApi.register(payload);
      if (data.access_token) {
        await applySession(data);
      }
      return data;
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      /* ignore */
    }
    setAccessToken(null);
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (minRole) => {
      if (!user) return false;
      return ROLE_RANK[user.role] >= ROLE_RANK[minRole];
    },
    [user]
  );

  const isExpert = Boolean(user && ROLE_RANK[user.role] >= ROLE_RANK.VET_EXPERT);

  return (
    <AuthContext.Provider
      value={{ user, setUser, loading, login, register, logout, hasRole, isExpert, reloadProfile: loadProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
