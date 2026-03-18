import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI, subscriptionAPI } from '../services/api';

interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'user' | 'admin' | 'super-admin';
  plan: 'free' | 'pro' | 'premium';
  createdAt: string;
}

interface Subscription {
  plan: 'free' | 'pro' | 'premium';
  status: 'active' | 'inactive' | 'cancelled';
  expiresAt?: string;
  features: {
    maxMeetingDuration: number;
    maxMeetingsPerMonth: number;
    recording: boolean;
    aiSummary: boolean;
    screenShare: boolean;
    customBackgrounds: boolean;
  };
}

interface LoginResult {
  success: boolean;
  error?: string;
  user?: User;
}

interface AuthContextType {
  user: User | null;
  subscription: Subscription | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateProfile: (data: { name?: string; avatar?: string }) => Promise<void>;
  refreshSubscription: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check authentication on mount
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      if (authAPI.isAuthenticated()) {
        const cachedUser = authAPI.getCurrentUser();
        if (cachedUser) {
          setUser(cachedUser);
        }
        
        // Fetch fresh user data
        const { user: freshUser } = await authAPI.getProfile();
        setUser(freshUser);
        localStorage.setItem('meetspace_user', JSON.stringify(freshUser));
        
        // Fetch subscription
        await refreshSubscription();
      }
    } catch (err) {
      console.error('Auth check failed:', err);
      authAPI.logout();
      setUser(null);
      setSubscription(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<LoginResult> => {
    try {
      setLoading(true);
      setError(null);
      
      const { user: userData } = await authAPI.login(email, password);
      setUser(userData);
      
      // Store user data for role-based redirect
      localStorage.setItem('meetspace_user', JSON.stringify(userData));
      
      // Fetch subscription after login
      await refreshSubscription();
      
      return { success: true, user: userData };
    } catch (err: any) {
      const errorMessage = err.message || 'Login failed';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const register = async (name: string, email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      setLoading(true);
      setError(null);
      
      const { user: userData } = await authAPI.register(name, email, password);
      setUser(userData);
      
      // Store user data
      localStorage.setItem('meetspace_user', JSON.stringify(userData));
      
      // Set default free subscription
      setSubscription({
        plan: 'free',
        status: 'active',
        features: {
          maxMeetingDuration: 40,
          maxMeetingsPerMonth: 5,
          recording: false,
          aiSummary: false,
          screenShare: true,
          customBackgrounds: false,
        },
      });
      
      return { success: true };
    } catch (err: any) {
      const errorMessage = err.message || 'Registration failed';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    authAPI.logout();
    setUser(null);
    setSubscription(null);
    setError(null);
    localStorage.removeItem('meetspace_user');
  };

  const updateProfile = async (data: { name?: string; avatar?: string }) => {
    try {
      const { user: updatedUser } = await authAPI.updateProfile(data);
      setUser(updatedUser);
      localStorage.setItem('meetspace_user', JSON.stringify(updatedUser));
    } catch (err: any) {
      setError(err.message || 'Failed to update profile');
      throw err;
    }
  };

  const refreshSubscription = async () => {
    try {
      const { subscription: sub } = await subscriptionAPI.getCurrent();
      setSubscription(sub);
    } catch (err) {
      // Default to free plan if fetch fails
      setSubscription({
        plan: 'free',
        status: 'active',
        features: {
          maxMeetingDuration: 40,
          maxMeetingsPerMonth: 5,
          recording: false,
          aiSummary: false,
          screenShare: true,
          customBackgrounds: false,
        },
      });
    }
  };

  const clearError = () => {
    setError(null);
  };

  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'admin' || user?.role === 'super-admin';
  const isSuperAdmin = user?.role === 'super-admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        subscription,
        loading,
        error,
        isAuthenticated,
        isAdmin,
        isSuperAdmin,
        login,
        register,
        logout,
        updateProfile,
        refreshSubscription,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
