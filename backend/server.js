const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

// Import security middleware
const {
  generalLimiter,
  authLimiter,
  paymentLimiter,
  helmetConfig,
  corsOptions,
  sanitizeInput,
  preventInjection,
  securityLogger,
  secureErrorHandler,
  enforceHTTPS,
  ipBlocker,
  mongoSanitize,
  xssClean,
  hpp
} = require('./middleware/security');

// Redis Service
const { redisService } = require('./services/redisService');

const app = express();
const server = http.createServer(app);

// Socket.io setup with security
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  },
  pingTimeout: 60000,
  pingInterval: 25000
});

// ===========================================
// SECURITY MIDDLEWARE (Order matters!)
// ===========================================

// Enforce HTTPS in production
app.use(enforceHTTPS);

// Trust proxy for rate limiting behind reverse proxy
app.set('trust proxy', 1);

// Security headers with Helmet
app.use(helmet({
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
      objectSrc: ["'none'"]
    }
  },
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginEmbedderPolicy: false
}));

// IP blocking for suspicious activity
app.use(ipBlocker);

// Security logging
app.use(securityLogger);

// CORS configuration
app.use(cors(corsOptions));

// Rate limiting - general
app.use('/api/', generalLimiter);

// Compression
app.use(compression());

// Logging (disabled in production)
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Body parser with limits
app.use(express.json({ 
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Input sanitization
app.use(sanitizeInput);

// NoSQL injection prevention
app.use(mongoSanitize);

// XSS protection
app.use(xssClean);

// HTTP Parameter Pollution protection
app.use(hpp);

// Prevent injection attacks
app.use(preventInjection);

// Static files with security headers
app.use('/uploads', express.static('uploads', {
  setHeaders: (res) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Content-Security-Policy', "default-src 'none'");
  }
}));

// ===========================================
// DATABASE CONNECTIONS
// ===========================================

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB Connected'))
.catch(err => {
  console.error('❌ MongoDB Connection Error:', err.message);
  process.exit(1);
});

// Redis Connection
redisService.connect().then((connected) => {
  if (connected) {
    console.log('✅ Redis Connected');
  } else {
    console.log('⚠️ Redis: Using in-memory fallback');
  }
});

// ===========================================
// ROUTES
// ===========================================

// Import routes
const authRoutes = require('./routes/auth');
const meetingRoutes = require('./routes/meetings');
const recordingRoutes = require('./routes/recordings');
const subscriptionRoutes = require('./routes/subscription');
const paymentRoutes = require('./routes/payment');
const adminRoutes = require('./routes/admin');
const aiRoutes = require('./routes/ai');
const withdrawRoutes = require('./routes/withdraw');
const remoteControlRoutes = require('./routes/remoteControlRoutes');
const securityRoutes = require('./routes/security');

// AI Module Routes
const AI_routes = require('./routes/AI_routes');
const aiSuggestionRoutes = require('./routes/aiSuggestion');
const adminAnalyticsRoutes = require('./routes/adminAnalytics');

// Cache Routes
const cacheRoutes = require('./routes/cache');

// Apply routes with appropriate rate limiters
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/recordings', recordingRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/payment', paymentLimiter, paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/withdraw', withdrawRoutes);
app.use('/api/remote-control', remoteControlRoutes);
app.use('/api/security', securityRoutes);

// AI Module Routes
app.use('/api/ai-modules', AI_routes);
app.use('/api/ai-suggestions', aiSuggestionRoutes);
app.use('/api/admin/analytics', adminAnalyticsRoutes);

// Cache Routes
app.use('/api/cache', cacheRoutes);

// ===========================================
// HEALTH CHECK
// ===========================================

app.get('/health', async (req, res) => {
  const redisHealth = await redisService.healthCheck();
  const mongoHealth = mongoose.connection.readyState === 1;
  const cacheStats = redisService.getStats();
  
  res.json({ 
    status: mongoHealth ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '1.0.0',
    services: {
      mongodb: mongoHealth ? 'connected' : 'disconnected',
      redis: redisHealth ? 'connected' : (cacheStats.fallbackSize >= 0 ? 'fallback' : 'disconnected')
    },
    cache: {
      hits: cacheStats.hits,
      misses: cacheStats.misses,
      hitRate: cacheStats.hitRate
    },
    security: {
      https: process.env.NODE_ENV === 'production',
      rateLimiting: true,
      helmet: true,
      cors: true
    }
  });
});

// ===========================================
// SOCKET.IO HANDLERS
// ===========================================

const socketHandler = require('./socket/handler');
socketHandler(io);

// ===========================================
// ERROR HANDLING
// ===========================================

// Secure error handler (hides stack traces in production)
app.use(secureErrorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    success: false,
    error: 'Route not found' 
  });
});

// ===========================================
// STARTUP TASKS
// ===========================================

// Create super admin on startup
const createSuperAdmin = require('./utils/createSuperAdmin');
createSuperAdmin();

// ===========================================
// SERVER STARTUP
// ===========================================

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔒 Security: Enabled`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    mongoose.connection.close(false, () => {
      console.log('Server closed.');
      process.exit(0);
    });
  });
});

module.exports = { app, io };
