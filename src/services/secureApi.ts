// ===========================================
// SECURE API CLIENT
// ===========================================

import { secureStorage, csrf, handleApiError, sanitizeInput } from '../utils/security';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  errors?: Array<{ field: string; message: string }>;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: unknown;
  headers?: Record<string, string>;
  requireAuth?: boolean;
  includeCredentials?: boolean;
}

// ===========================================
// TOKEN REFRESH LOGIC
// ===========================================

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = secureStorage.getRefreshToken();
  
  if (!refreshToken) {
    return null;
  }

  try {
    const response = await fetch(`${API_URL}/security/refresh-token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ refreshToken })
    });

    if (!response.ok) {
      secureStorage.clearTokens();
      return null;
    }

    const data = await response.json();
    
    if (data.success && data.accessToken) {
      secureStorage.setAccessToken(data.accessToken, 15 * 60 * 1000); // 15 minutes
      if (data.refreshToken) {
        secureStorage.setRefreshToken(data.refreshToken);
      }
      return data.accessToken;
    }

    return null;
  } catch (error) {
    console.error('Token refresh failed:', error);
    return null;
  }
};

const ensureValidToken = async (): Promise<string | null> => {
  let token = secureStorage.getAccessToken();

  // If token exists and not expiring soon, use it
  if (token && !secureStorage.isTokenExpiringSoon()) {
    return token;
  }

  // Token expired or expiring soon, refresh it
  if (!isRefreshing) {
    isRefreshing = true;
    refreshPromise = refreshAccessToken();
  }

  // Wait for the refresh to complete
  token = await refreshPromise;
  isRefreshing = false;
  refreshPromise = null;

  return token;
};

// ===========================================
// SECURE FETCH
// ===========================================

export const secureFetch = async <T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> => {
  const {
    method = 'GET',
    body,
    headers = {},
    requireAuth = true,
    includeCredentials = true
  } = options;

  try {
    // Build headers
    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
      ...csrf.getHeaders()
    };

    // Add auth token if required
    if (requireAuth) {
      const token = await ensureValidToken();
      
      if (!token) {
        return {
          success: false,
          error: 'Authentication required. Please log in.'
        };
      }
      
      requestHeaders['Authorization'] = `Bearer ${token}`;
    }

    // Sanitize body data
    let sanitizedBody = body;
    if (body && typeof body === 'object') {
      sanitizedBody = sanitizeObject(body as Record<string, unknown>);
    }

    // Make request
    const response = await fetch(`${API_URL}${endpoint}`, {
      method,
      headers: requestHeaders,
      body: sanitizedBody ? JSON.stringify(sanitizedBody) : undefined,
      credentials: includeCredentials ? 'include' : 'omit'
    });

    // Parse response
    const data = await response.json();

    // Handle different status codes
    if (!response.ok) {
      // Token expired, try to refresh
      if (response.status === 401 && requireAuth) {
        const newToken = await refreshAccessToken();
        
        if (newToken) {
          // Retry the request with new token
          return secureFetch<T>(endpoint, {
            ...options,
            headers: {
              ...headers,
              'Authorization': `Bearer ${newToken}`
            }
          });
        }
        
        // Refresh failed, clear tokens
        secureStorage.clearTokens();
      }

      return {
        success: false,
        error: data.error || 'Request failed',
        errors: data.errors
      };
    }

    return {
      success: true,
      data: data.data || data
    };
  } catch (error) {
    const safeError = handleApiError(error);
    return {
      success: false,
      error: safeError.message
    };
  }
};

// ===========================================
// HELPER FUNCTIONS
// ===========================================

const sanitizeObject = (obj: Record<string, unknown>): Record<string, unknown> => {
  const sanitized: Record<string, unknown> = {};
  
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeInput(value);
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value as Record<string, unknown>);
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized;
};

// ===========================================
// API METHODS
// ===========================================

export const secureApi = {
  get: <T>(endpoint: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    secureFetch<T>(endpoint, { ...options, method: 'GET' }),

  post: <T>(endpoint: string, body?: unknown, options?: Omit<RequestOptions, 'method'>) =>
    secureFetch<T>(endpoint, { ...options, method: 'POST', body }),

  put: <T>(endpoint: string, body?: unknown, options?: Omit<RequestOptions, 'method'>) =>
    secureFetch<T>(endpoint, { ...options, method: 'PUT', body }),

  patch: <T>(endpoint: string, body?: unknown, options?: Omit<RequestOptions, 'method'>) =>
    secureFetch<T>(endpoint, { ...options, method: 'PATCH', body }),

  delete: <T>(endpoint: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    secureFetch<T>(endpoint, { ...options, method: 'DELETE' })
};

// ===========================================
// AUTH SPECIFIC METHODS
// ===========================================

export const secureAuth = {
  login: async (email: string, password: string) => {
    const response = await secureFetch<{
      token: string;
      refreshToken: string;
      user: {
        id: string;
        name: string;
        email: string;
        role: string;
      };
    }>('/auth/login', {
      method: 'POST',
      body: { email, password },
      requireAuth: false
    });

    if (response.success && response.data) {
      secureStorage.setAccessToken(response.data.token, 15 * 60 * 1000);
      if (response.data.refreshToken) {
        secureStorage.setRefreshToken(response.data.refreshToken);
      }
    }

    return response;
  },

  register: async (name: string, email: string, password: string) => {
    const response = await secureFetch<{
      token: string;
      refreshToken: string;
      user: {
        id: string;
        name: string;
        email: string;
        role: string;
      };
    }>('/auth/register', {
      method: 'POST',
      body: { name, email, password },
      requireAuth: false
    });

    if (response.success && response.data) {
      secureStorage.setAccessToken(response.data.token, 15 * 60 * 1000);
      if (response.data.refreshToken) {
        secureStorage.setRefreshToken(response.data.refreshToken);
      }
    }

    return response;
  },

  logout: async () => {
    const refreshToken = secureStorage.getRefreshToken();
    
    await secureFetch('/security/logout', {
      method: 'POST',
      body: { refreshToken }
    });

    secureStorage.clearTokens();
  },

  logoutAll: async () => {
    await secureFetch('/security/logout-all', {
      method: 'POST'
    });

    secureStorage.clearTokens();
  },

  getProfile: () => secureApi.get('/auth/profile'),

  updateProfile: (data: { name?: string; avatar?: string }) =>
    secureApi.put('/auth/profile', data),

  changePassword: (currentPassword: string, newPassword: string) =>
    secureApi.post('/auth/change-password', { currentPassword, newPassword })
};

export default secureApi;
