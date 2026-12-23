import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getProfile, loginUser, logoutUser, registerUser } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const token = localStorage.getItem('synthoai_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const response = await getProfile();
      setUser(response.data);
    } catch (error) {
      localStorage.removeItem('synthoai_token');
      setUser(null);
      console.error('Unable to restore the saved session', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const handleLogin = async (credentials) => {
    const response = await loginUser(credentials);

    if (!response.success || !response.token || !response.data) {
      throw new Error(response.message || 'Login response was incomplete');
    }

    localStorage.setItem('synthoai_token', response.token);
    setUser(response.data);
    return response;
  };

  const handleRegister = async (data) => {
    const response = await registerUser(data);

    if (!response.success || !response.token || !response.data) {
      throw new Error(response.message || 'Registration response was incomplete');
    }

    localStorage.setItem('synthoai_token', response.token);
    setUser(response.data);
    return response;
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (error) {
      console.warn('Logout request failed', error);
    }
    localStorage.removeItem('synthoai_token');
    setUser(null);
  };

  const updateUser = (updatedUser) => setUser((currentUser) => ({ ...currentUser, ...updatedUser }));

  const value = useMemo(() => ({
    user,
    loading,
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
    refreshUser,
    updateUser,
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
