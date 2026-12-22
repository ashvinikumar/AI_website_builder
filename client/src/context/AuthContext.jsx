/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/axios.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState({ initialCredits: 2, costs: { creation: 1, revision: 1 } });

  useEffect(() => {
    api
      .get('/api/user/plans')
      .then(({ data }) => setConfig({ initialCredits: data.initialCredits, costs: data.costs }))
      .catch(() => {});
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/api/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    const { data } = await api.post('/api/auth/login', { email, password });
    setUser(data.user);
    return data.user;
  };

  const register = async (name, email, password) => {
    const { data } = await api.post('/api/auth/register', { name, email, password });
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    await api.post('/api/auth/logout').catch(() => {});
    setUser(null);
  };

  const setCredits = useCallback((credits) => {
    if (typeof credits === 'number') setUser((u) => (u ? { ...u, credits } : u));
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, config, login, register, logout, refreshUser, setCredits }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

export const credits = (n) => `${n} credit${n === 1 ? '' : 's'}`;
