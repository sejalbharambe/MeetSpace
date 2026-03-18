const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const cors = require('cors');
const crypto = require('crypto');

// ===========================================
// RATE LIMITING CONFIGURATIONS
// ===========================================

// General API rate limiter
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: {
    success: false,
    error: 'Too many requests, please try again later.',
    retryAfter: 15 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting for health checks
    return req.path === '/health' || req.path === '/api/health';
  }
});

// Strict auth rate limiter (login/register)
const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // 10 attempts per hour
  message: {
    success: false,
    error: 'Too many authentication attempts. Please try again in an hour.',
    retryAfter: 60 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true
});

// Password reset limiter
const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // 5 attempts per hour
  message: {
    success: false,
    error: 'Too many password reset attempts. Please try again later.',
    retryAfter: 60 * 60
  }
});

// API key rate limiter (for external integrations)
const apiKeyLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 requests per minute
  keyGenerator: (req) => {
    return req.headers['x-api-key'] || req.ip;
  },
  message: {
    success: false,
    error: 'API rate limit exceeded.',
    retryAfter: 60
  }
});

// Payment rate limiter
const paymentLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 payment attempts per hour
  message: {
    success: false,
    error: 'Too many payment attempts. Please try again later.',
    retryAfter: 60 * 60
  }
});

// ===========================================
// HELMET CONFIGURATION
// ===========================================

const helmetConfig = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://checkout.razorpay.com"],
      frameSrc: ["'self'", "https://api.razorpay.com"],
      connectSrc: ["'self'", "wss:", "https:"],
      mediaSrc: ["'self'", "blob:", "https:"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null
    }
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  noSniff: true,
  xssFilter: true,
  referrerPolicy: { policy: "strict-origin-when-cross-origin" }
});

// ===========================================
// CORS CONFIGURATION
// ===========================================

const corsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = [
      process.env.FRONTEND_URL,
      'http://localhost:5173',
      'http://localhost:3000'
    ].filter(Boolean);

    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-API-Key',
    'X-CSRF-Token'
  ],
  exposedHeaders: ['X-Total-Count', 'X-Page', 'X-Limit'],
  maxAge: 86400 // 24 hours
};

// ===========================================
// CSRF PROTECTION
// ===========================================

const csrfTokens = new Map();

const generateCSRFToken = (sessionId) => {
  const token = crypto.randomBytes(32).toString('hex');
  csrfTokens.set(sessionId, {
    token,
    createdAt: Date.now()
  });
  
  // Clean up old tokens
  cleanupCSRFTokens();
  
  return token;
};

const cleanupCSRFTokens = () => {
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours
  const now = Date.now();
  
  for (const [key, value] of csrfTokens.entries()) {
    if (now - value.createdAt > maxAge) {
      csrfTokens.delete(key);
    }
  }
};

const csrfProtection = (req, res, next) => {
  // Skip for GET, HEAD, OPTIONS requests
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  // Skip for API key authenticated requests
  if (req.headers['x-api-key']) {
    return next();
  }

  // Skip for webhook endpoints
  if (req.path.includes('/webhook')) {
    return next();
  }

  const csrfToken = req.headers['x-csrf-token'];
  const sessionId = req.headers['x-session-id'] || req.ip;

  if (!csrfToken) {
    return res.status(403).json({
      success: false,
      error: 'CSRF token missing'
    });
  }

  const storedToken = csrfTokens.get(sessionId);
  
  if (!storedToken || storedToken.token !== csrfToken) {
    return res.status(403).json({
      success: false,
      error: 'Invalid CSRF token'
    });
  }

  next();
};

const getCSRFToken = (req, res) => {
  const sessionId = req.headers['x-session-id'] || req.ip;
  const token = generateCSRFToken(sessionId);
  
  res.json({
    success: true,
    csrfToken: token
  });
};

// ===========================================
// INPUT SANITIZATION
// ===========================================

const sanitizeInput = (req, res, next) => {
  // Sanitize body
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  
  // Sanitize query params
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }
  
  // Sanitize params
  if (req.params) {
    req.params = sanitizeObject(req.params);
  }
  
  next();
};

const sanitizeObject = (obj) => {
  if (typeof obj !== 'object' || obj === null) {
    return sanitizeValue(obj);
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }
  
  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    // Skip MongoDB operators that start with $
    if (key.startsWith('$')) {
      continue;
    }
    sanitized[key] = sanitizeObject(value);
  }
  
  return sanitized;
};

const sanitizeValue = (value) => {
  if (typeof value !== 'string') {
    return value;
  }
  
  // Remove potential XSS characters
  return value
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim();
};

// ===========================================
// SQL/NoSQL INJECTION PREVENTION
// ===========================================

const preventInjection = (req, res, next) => {
  const checkForInjection = (obj) => {
    if (typeof obj !== 'object' || obj === null) {
      return false;
    }
    
    for (const key of Object.keys(obj)) {
      // Check for MongoDB operators
      if (key.startsWith('$')) {
        return true;
      }
      
      if (typeof obj[key] === 'object' && checkForInjection(obj[key])) {
        return true;
      }
    }
    
    return false;
  };
  
  if (checkForInjection(req.body) || checkForInjection(req.query)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid input detected'
    });
  }
  
  next();
};

// ===========================================
// REQUEST LOGGING (Security Audit)
// ===========================================

const securityLogger = (req, res, next) => {
  const logData = {
    timestamp: new Date().toISOString(),
    method: req.method,
    path: req.path,
    ip: req.ip || req.connection.remoteAddress,
    userAgent: req.headers['user-agent'],
    userId: req.user?.id || 'anonymous'
  };
  
  // Log suspicious patterns
  if (req.path.includes('..') || 
      req.path.includes('%00') ||
      /[<>'"`;]/.test(req.originalUrl)) {
    console.warn('[SECURITY] Suspicious request:', logData);
  }
  
  // Store in response for later logging
  res.securityLog = logData;
  
  next();
};

// ===========================================
// ERROR HANDLER (Hide Stack Traces)
// ===========================================

const secureErrorHandler = (err, req, res, next) => {
  // Log the full error internally
  console.error('[ERROR]', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString()
  });
  
  // Don't expose error details in production
  const isProduction = process.env.NODE_ENV === 'production';
  
  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: isProduction ? undefined : err.errors
    });
  }
  
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: 'Invalid ID format'
    });
  }
  
  if (err.code === 11000) {
    return res.status(400).json({
      success: false,
      error: 'Duplicate entry detected'
    });
  }
  
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      error: 'Invalid token'
    });
  }
  
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      error: 'Token expired'
    });
  }
  
  // Generic error response
  res.status(err.status || 500).json({
    success: false,
    error: isProduction ? 'An unexpected error occurred' : err.message,
    ...(isProduction ? {} : { stack: err.stack })
  });
};

// ===========================================
// HTTPS ENFORCEMENT
// ===========================================

const enforceHTTPS = (req, res, next) => {
  if (process.env.NODE_ENV !== 'production') {
    return next();
  }
  
  // Check for Heroku/Render/Railway proxy headers
  if (req.headers['x-forwarded-proto'] !== 'https') {
    return res.redirect(301, `https://${req.hostname}${req.url}`);
  }
  
  next();
};

// ===========================================
// IP BLOCKING
// ===========================================

const blockedIPs = new Set();
const suspiciousActivity = new Map();

const ipBlocker = (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  
  if (blockedIPs.has(ip)) {
    return res.status(403).json({
      success: false,
      error: 'Access denied'
    });
  }
  
  // Track suspicious activity
  const activity = suspiciousActivity.get(ip) || { count: 0, lastAttempt: Date.now() };
  
  // Reset if more than 1 hour since last attempt
  if (Date.now() - activity.lastAttempt > 60 * 60 * 1000) {
    activity.count = 0;
  }
  
  // Block after 100 suspicious requests in an hour
  if (activity.count > 100) {
    blockedIPs.add(ip);
    console.warn(`[SECURITY] Blocked IP: ${ip}`);
    return res.status(403).json({
      success: false,
      error: 'Access denied'
    });
  }
  
  next();
};

const trackSuspiciousActivity = (ip) => {
  const activity = suspiciousActivity.get(ip) || { count: 0, lastAttempt: Date.now() };
  activity.count++;
  activity.lastAttempt = Date.now();
  suspiciousActivity.set(ip, activity);
};

// ===========================================
// EXPORTS
// ===========================================

module.exports = {
  // Rate limiters
  generalLimiter,
  authLimiter,
  passwordResetLimiter,
  apiKeyLimiter,
  paymentLimiter,
  
  // Security middleware
  helmetConfig,
  corsOptions,
  cors: cors(corsOptions),
  csrfProtection,
  getCSRFToken,
  sanitizeInput,
  preventInjection,
  securityLogger,
  secureErrorHandler,
  enforceHTTPS,
  ipBlocker,
  trackSuspiciousActivity,
  
  // MongoDB sanitization (re-export)
  mongoSanitize: mongoSanitize(),
  xssClean: xss(),
  hpp: hpp()
};
