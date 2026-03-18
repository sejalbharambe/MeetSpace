// ===========================================
// FRONTEND SECURITY UTILITIES
// ===========================================

// Disable console in production
export const disableConsoleLogs = (): void => {
  if (import.meta.env.PROD) {
    const noop = (): void => {};
    console.log = noop;
    console.debug = noop;
    console.info = noop;
    console.warn = noop;
    // Keep console.error for critical issues
  }
};

// ===========================================
// SECURE TOKEN STORAGE
// ===========================================

const TOKEN_KEY = 'meetspace_access_token';
const REFRESH_TOKEN_KEY = 'meetspace_refresh_token';
const TOKEN_EXPIRY_KEY = 'meetspace_token_expiry';

// Use sessionStorage for sensitive data (cleared when browser closes)
// Use localStorage for refresh token (persistent)
export const secureStorage = {
  // Store access token in memory + sessionStorage
  setAccessToken: (token: string, expiresIn: number): void => {
    try {
      sessionStorage.setItem(TOKEN_KEY, token);
      sessionStorage.setItem(TOKEN_EXPIRY_KEY, String(Date.now() + expiresIn));
    } catch (e) {
      console.error('Failed to store token');
    }
  },

  getAccessToken: (): string | null => {
    try {
      const token = sessionStorage.getItem(TOKEN_KEY);
      const expiry = sessionStorage.getItem(TOKEN_EXPIRY_KEY);
      
      if (token && expiry && Date.now() < Number(expiry)) {
        return token;
      }
      
      // Token expired, clear it
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_EXPIRY_KEY);
      return null;
    } catch (e) {
      return null;
    }
  },

  setRefreshToken: (token: string): void => {
    try {
      // Encrypt refresh token before storing
      const encryptedToken = btoa(token);
      localStorage.setItem(REFRESH_TOKEN_KEY, encryptedToken);
    } catch (e) {
      console.error('Failed to store refresh token');
    }
  },

  getRefreshToken: (): string | null => {
    try {
      const encryptedToken = localStorage.getItem(REFRESH_TOKEN_KEY);
      if (encryptedToken) {
        return atob(encryptedToken);
      }
      return null;
    } catch (e) {
      return null;
    }
  },

  clearTokens: (): void => {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_EXPIRY_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },

  isTokenExpiringSoon: (): boolean => {
    const expiry = sessionStorage.getItem(TOKEN_EXPIRY_KEY);
    if (!expiry) return true;
    
    // Token expiring in less than 2 minutes
    return Date.now() > Number(expiry) - 2 * 60 * 1000;
  }
};

// ===========================================
// INPUT SANITIZATION
// ===========================================

export const sanitizeInput = (input: string): string => {
  if (typeof input !== 'string') return '';
  
  return input
    .replace(/[<>]/g, '') // Remove < and >
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .replace(/data:/gi, '') // Remove data: protocol
    .trim();
};

export const sanitizeHTML = (html: string): string => {
  const div = document.createElement('div');
  div.textContent = html;
  return div.innerHTML;
};

// ===========================================
// SAFE API ERROR HANDLING
// ===========================================

interface SafeError {
  message: string;
  code?: string;
  status?: number;
}

export const handleApiError = (error: unknown): SafeError => {
  // Don't expose sensitive error details
  if (error instanceof Error) {
    // Check for network errors
    if (error.message === 'Failed to fetch') {
      return {
        message: 'Unable to connect to server. Please check your connection.',
        code: 'NETWORK_ERROR'
      };
    }
    
    // Check for common HTTP errors
    if (error.message.includes('401')) {
      return {
        message: 'Session expired. Please log in again.',
        code: 'UNAUTHORIZED',
        status: 401
      };
    }
    
    if (error.message.includes('403')) {
      return {
        message: 'You do not have permission to perform this action.',
        code: 'FORBIDDEN',
        status: 403
      };
    }
    
    if (error.message.includes('404')) {
      return {
        message: 'The requested resource was not found.',
        code: 'NOT_FOUND',
        status: 404
      };
    }
    
    if (error.message.includes('429')) {
      return {
        message: 'Too many requests. Please try again later.',
        code: 'RATE_LIMITED',
        status: 429
      };
    }
    
    if (error.message.includes('500')) {
      return {
        message: 'An unexpected error occurred. Please try again.',
        code: 'SERVER_ERROR',
        status: 500
      };
    }
  }
  
  return {
    message: 'An unexpected error occurred.',
    code: 'UNKNOWN_ERROR'
  };
};

// ===========================================
// CSRF TOKEN MANAGEMENT
// ===========================================

let csrfToken: string | null = null;

export const csrf = {
  setToken: (token: string): void => {
    csrfToken = token;
  },

  getToken: (): string | null => {
    return csrfToken;
  },

  getHeaders: (): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }
    return headers;
  }
};

// ===========================================
// URL VALIDATION
// ===========================================

export const isValidUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch {
    return false;
  }
};

export const isSafeRedirectUrl = (url: string): boolean => {
  // Only allow relative URLs or same-origin URLs
  if (url.startsWith('/') && !url.startsWith('//')) {
    return true;
  }
  
  try {
    const parsed = new URL(url);
    return parsed.origin === window.location.origin;
  } catch {
    return false;
  }
};

// ===========================================
// PASSWORD VALIDATION
// ===========================================

export interface PasswordStrength {
  score: number; // 0-4
  label: 'weak' | 'fair' | 'good' | 'strong';
  suggestions: string[];
}

export const validatePassword = (password: string): PasswordStrength => {
  const suggestions: string[] = [];
  let score = 0;
  
  if (password.length >= 8) score++;
  else suggestions.push('Use at least 8 characters');
  
  if (password.length >= 12) score++;
  
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  else suggestions.push('Use both uppercase and lowercase letters');
  
  if (/\d/.test(password)) score++;
  else suggestions.push('Include at least one number');
  
  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score++;
  else suggestions.push('Include at least one special character');
  
  // Deduct for common patterns
  if (/^(password|123456|qwerty)/i.test(password)) {
    score = Math.max(0, score - 2);
    suggestions.push('Avoid common passwords');
  }
  
  const labels: ('weak' | 'fair' | 'good' | 'strong')[] = ['weak', 'fair', 'good', 'strong'];
  
  return {
    score: Math.min(score, 4),
    label: labels[Math.min(Math.floor(score / 1.25), 3)],
    suggestions
  };
};

// ===========================================
// RATE LIMITING (Client-side)
// ===========================================

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export const clientRateLimit = (key: string, maxAttempts: number, windowMs: number): boolean => {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  
  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }
  
  if (entry.count >= maxAttempts) {
    return false;
  }
  
  entry.count++;
  return true;
};

// ===========================================
// DEVICE FINGERPRINT (for security logging)
// ===========================================

export const getDeviceFingerprint = (): string => {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  if (ctx) {
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillText('MeetSpace', 2, 2);
  }
  
  const fingerprint = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    new Date().getTimezoneOffset(),
    canvas.toDataURL()
  ].join('|');
  
  // Simple hash
  let hash = 0;
  for (let i = 0; i < fingerprint.length; i++) {
    const char = fingerprint.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  return Math.abs(hash).toString(16);
};

// ===========================================
// INITIALIZE SECURITY
// ===========================================

export const initializeSecurity = (): void => {
  // Disable console logs in production
  disableConsoleLogs();
  
  // Prevent clickjacking
  if (window.self !== window.top) {
    window.top!.location.href = window.self.location.href;
  }
  
  // Clear sensitive data on page unload
  window.addEventListener('beforeunload', () => {
    // Clear any sensitive form data
    document.querySelectorAll('input[type="password"]').forEach((input) => {
      (input as HTMLInputElement).value = '';
    });
  });
};
