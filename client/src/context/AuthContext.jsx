import React, { createContext, useContext, useState, useEffect } from 'react';
import authService from '../api/authService';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = sessionStorage.getItem('labpartner_user') || localStorage.getItem('labpartner_user');
    try { return saved ? JSON.parse(saved) : null; } catch { return null; }
  });
  const [profile, setProfile] = useState(null);
  const [token, setToken] = useState(() => sessionStorage.getItem('labpartner_token') || localStorage.getItem('labpartner_token'));
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  // Toast notification helper
  const showToast = (message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Restore authenticated session on page refresh
  useEffect(() => {
    const initAuth = async () => {
      try {
        const data = await authService.getMe();
        if (data.success && data.user) {
          setUser(data.user);
          setProfile(data.profile);
          const storage = sessionStorage.getItem('labpartner_token') ? sessionStorage : localStorage;
          storage.setItem('labpartner_user', JSON.stringify(data.user));
        }
      } catch (err) {
        // Clear stale session
        localStorage.removeItem('labpartner_token');
        localStorage.removeItem('labpartner_user');
        sessionStorage.removeItem('labpartner_token');
        sessionStorage.removeItem('labpartner_user');
        setUser(null);
        setProfile(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  // Login handler
  const login = async (email, password, rememberMe = true) => {
    try {
      const data = await authService.login(email, password);
      if (data.success) {
        const { token: newToken, user: newUser, profile: newProfile } = data;
        
        if (!newToken || !newUser) return { success: false, error: 'The server returned an incomplete session. Please try again.' };
        localStorage.removeItem('labpartner_token');
        localStorage.removeItem('labpartner_user');
        sessionStorage.removeItem('labpartner_token');
        sessionStorage.removeItem('labpartner_user');
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem('labpartner_token', newToken);
        storage.setItem('labpartner_user', JSON.stringify(newUser));

        setToken(newToken);
        setUser(newUser);
        setProfile(newProfile);
        showToast(`Welcome back, ${newUser.fullName || newUser.name}!`, 'success');
        return { success: true, user: newUser };
      }
      return { success: false, error: data.message || 'Login failed' };
    } catch (err) {
      const status = err.response?.status;
      const serverMessage = err.response?.data?.message;
      let msg;
      if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
        msg = 'The server took too long to respond. Please wait a moment and try again.';
      } else if (status === 401) {
        msg = 'Invalid email address or password. Please check your details.';
      } else if (status >= 500) {
        msg = 'The server is temporarily unavailable. Please try again shortly.';
      } else if (typeof serverMessage === 'string') {
        msg = serverMessage;
      } else if (err.request && !err.response) {
        msg = 'Could not reach the server. Check your internet connection and try again.';
      } else {
        msg = 'Sign-in could not be completed. Please try again.';
      }
      showToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  // Registration handler
  const register = async (userData) => {
    try {
      const data = await authService.register(userData);
      if (data.success) {
        showToast('Registration complete! Please sign in with your credentials.', 'success');
        return { success: true };
      }
      return { success: false, error: data.message || 'Registration failed' };
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed. Please check your information.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }
  };

  // Logout handler
  const logout = async () => {
    try {
      await authService.logout();
    } catch (err) {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('labpartner_token');
      localStorage.removeItem('labpartner_user');
      sessionStorage.removeItem('labpartner_token');
      sessionStorage.removeItem('labpartner_user');
      setToken(null);
      setUser(null);
      setProfile(null);
      showToast('You have been signed out safely.', 'info');
    }
  };

  // Refresh profile & user data
  const refreshMe = async () => {
    try {
      const data = await authService.getMe();
      if (data.success) {
        setUser(data.user);
        setProfile(data.profile);
        const storage = sessionStorage.getItem('labpartner_token') ? sessionStorage : localStorage;
          storage.setItem('labpartner_user', JSON.stringify(data.user));
      }
    } catch (err) {
      console.error('Session sync error:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        token,
        loading,
        isAuthenticated: !!user,
        toasts,
        showToast,
        removeToast,
        login,
        register,
        logout,
        refreshMe,
        setUser,
        setProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
