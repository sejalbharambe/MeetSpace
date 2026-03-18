const { redisService, CACHE_CONFIG } = require('../services/redisService');

// Cache middleware factory
const cacheMiddleware = (options = {}) => {
  const {
    prefix = '',
    ttl = CACHE_CONFIG.TTL.MEDIUM,
    keyGenerator = null,
    condition = null
  } = options;

  return async (req, res, next) => {
    // Skip caching for non-GET requests
    if (req.method !== 'GET') {
      return next();
    }

    // Check condition
    if (condition && !condition(req)) {
      return next();
    }

    // Generate cache key
    const key = keyGenerator 
      ? keyGenerator(req)
      : `meetspace:${prefix}${req.originalUrl}`;

    try {
      // Try to get from cache
      const cached = await redisService.get(key);
      
      if (cached) {
        // Add cache header
        res.set('X-Cache', 'HIT');
        res.set('X-Cache-Key', key);
        return res.json(cached);
      }

      // Store original json method
      const originalJson = res.json.bind(res);

      // Override json method to cache response
      res.json = async (data) => {
        // Only cache successful responses
        if (res.statusCode >= 200 && res.statusCode < 300) {
          await redisService.set(key, data, ttl);
        }
        
        res.set('X-Cache', 'MISS');
        res.set('X-Cache-Key', key);
        return originalJson(data);
      };

      next();
    } catch (error) {
      console.error('Cache middleware error:', error);
      next();
    }
  };
};

// User profile cache
const cacheUserProfile = cacheMiddleware({
  prefix: CACHE_CONFIG.PREFIX.USER,
  ttl: CACHE_CONFIG.TTL.LONG,
  keyGenerator: (req) => `meetspace:${CACHE_CONFIG.PREFIX.USER}${req.params.id || req.user?.id}:profile`
});

// Meeting cache
const cacheMeeting = cacheMiddleware({
  prefix: CACHE_CONFIG.PREFIX.MEETING,
  ttl: CACHE_CONFIG.TTL.SHORT,
  keyGenerator: (req) => `meetspace:${CACHE_CONFIG.PREFIX.MEETING}${req.params.id}:data`
});

// Meeting list cache
const cacheMeetingList = cacheMiddleware({
  prefix: CACHE_CONFIG.PREFIX.MEETING,
  ttl: CACHE_CONFIG.TTL.SHORT,
  keyGenerator: (req) => `meetspace:${CACHE_CONFIG.PREFIX.MEETING}list:${req.user?.id}:${req.query.page || 1}`
});

// Analytics cache (longer TTL)
const cacheAnalytics = cacheMiddleware({
  prefix: CACHE_CONFIG.PREFIX.ANALYTICS,
  ttl: CACHE_CONFIG.TTL.MEDIUM,
  keyGenerator: (req) => {
    const period = req.query.period || 'daily';
    const endpoint = req.path.split('/').pop();
    return `meetspace:${CACHE_CONFIG.PREFIX.ANALYTICS}${endpoint}:${period}`;
  }
});

// Subscription cache
const cacheSubscription = cacheMiddleware({
  prefix: CACHE_CONFIG.PREFIX.SUBSCRIPTION,
  ttl: CACHE_CONFIG.TTL.HOUR,
  keyGenerator: (req) => `meetspace:${CACHE_CONFIG.PREFIX.SUBSCRIPTION}${req.params.userId || req.user?.id}`
});

// Recording cache
const cacheRecording = cacheMiddleware({
  prefix: CACHE_CONFIG.PREFIX.RECORDING,
  ttl: CACHE_CONFIG.TTL.LONG,
  keyGenerator: (req) => `meetspace:${CACHE_CONFIG.PREFIX.RECORDING}${req.params.id}`
});

// Cache invalidation middleware
const invalidateCache = (type) => {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);
    
    res.json = async (data) => {
      // Invalidate cache after successful mutation
      if (res.statusCode >= 200 && res.statusCode < 300) {
        try {
          switch (type) {
            case 'user':
              await redisService.invalidateUser(req.params.id || req.user?.id);
              break;
            case 'meeting':
              await redisService.invalidateMeeting(req.params.id);
              break;
            case 'analytics':
              await redisService.invalidateAnalytics();
              break;
            default:
              // Invalidate specific pattern
              if (typeof type === 'function') {
                const pattern = type(req);
                await redisService.delByPattern(pattern);
              }
          }
        } catch (error) {
          console.error('Cache invalidation error:', error);
        }
      }
      
      return originalJson(data);
    };
    
    next();
  };
};

// Rate limiting with Redis
const rateLimitRedis = (options = {}) => {
  const {
    windowMs = 60000,
    max = 100,
    keyGenerator = (req) => req.ip,
    message = 'Too many requests'
  } = options;

  return async (req, res, next) => {
    const key = `meetspace:${CACHE_CONFIG.PREFIX.RATE_LIMIT}${keyGenerator(req)}`;
    
    try {
      const current = await redisService.incr(key);
      
      if (current === 1) {
        await redisService.expire(key, Math.ceil(windowMs / 1000));
      }

      res.set('X-RateLimit-Limit', max);
      res.set('X-RateLimit-Remaining', Math.max(0, max - current));

      if (current > max) {
        return res.status(429).json({
          success: false,
          message,
          retryAfter: Math.ceil(windowMs / 1000)
        });
      }

      next();
    } catch (error) {
      // Fallback: allow request if Redis fails
      next();
    }
  };
};

// Session store with Redis
const sessionStore = {
  async get(sessionId) {
    return await redisService.get(`meetspace:${CACHE_CONFIG.PREFIX.SESSION}${sessionId}`);
  },
  
  async set(sessionId, data, ttl = CACHE_CONFIG.TTL.DAY) {
    return await redisService.set(
      `meetspace:${CACHE_CONFIG.PREFIX.SESSION}${sessionId}`,
      data,
      ttl
    );
  },
  
  async destroy(sessionId) {
    return await redisService.del(`meetspace:${CACHE_CONFIG.PREFIX.SESSION}${sessionId}`);
  }
};

module.exports = {
  cacheMiddleware,
  cacheUserProfile,
  cacheMeeting,
  cacheMeetingList,
  cacheAnalytics,
  cacheSubscription,
  cacheRecording,
  invalidateCache,
  rateLimitRedis,
  sessionStore
};
