import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import authService from '../services/authService';
import { setAccessToken } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  const applySession = useCallback((sessionData) => {
    if (sessionData?.accessToken) {
      setAccessToken(sessionData.accessToken);
    }
    setUser(sessionData?.user || null);
    setProfile(sessionData?.profile || null);
  }, []);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setProfile(null);
  }, []);

  const hydrateSession = useCallback(async () => {
    setIsBootstrapping(true);
    try {
      const refreshData = await authService.refresh();
      if (refreshData?.accessToken) {
        setAccessToken(refreshData.accessToken);
        const meData = await authService.getMe();
        setUser(meData.user);
        setProfile(meData.profile);
      } else {
        clearSession();
      }
    } catch {
      clearSession();
    } finally {
      setIsBootstrapping(false);
    }
  }, [clearSession]);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    applySession(data);
    return data;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    applySession(data);
    return data;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      clearSession();
    }
  };

  const refreshProfile = async () => {
    const meData = await authService.getMe();
    setUser(meData.user);
    setProfile(meData.profile);
    return meData;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAuthenticated: Boolean(user),
        isBootstrapping,
        login,
        register,
        logout,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

