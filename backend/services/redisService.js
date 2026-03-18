const Redis = require('ioredis');

// Cache configuration
const CACHE_CONFIG = {
  // TTL in seconds
  TTL: {
    SHORT: 60,           // 1 minute
    MEDIUM: 300,         // 5 minutes
    LONG: 1800,          // 30 minutes
    HOUR: 3600,          // 1 hour
    DAY: 86400,          // 24 hours
    WEEK: 604800         // 7 days
  },
  // Cache prefixes
  PREFIX: {
    USER: 'user:',
    MEETING: 'meeting:',
    ANALYTICS: 'analytics:',
    SUBSCRIPTION: 'subscription:',
    RECORDING: 'recording:',
    AI: 'ai:',
    SESSION: 'session:',
    RATE_LIMIT: 'ratelimit:'
  }
};

class RedisService {
  constructor() {
    this.client = null;
    this.isConnected = false;
    this.fallbackCache = new Map();
    this.stats = {
      hits: 0,
      misses: 0,
      errors: 0
    };
  }

  // Initialize Redis connection
  async connect() {
    try {
      const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
      
      this.client = new Redis(redisUrl, {
        maxRetriesPerRequest: 3,
        retryDelayOnFailover: 100,
        enableReadyCheck: true,
        lazyConnect: true,
        reconnectOnError: (err) => {
          const targetErrors = ['READONLY', 'ECONNRESET', 'ETIMEDOUT'];
          if (targetErrors.some(e => err.message.includes(e))) {
            return true;
          }
          return false;
        }
      });

      // Event listeners
      this.client.on('connect', () => {
        console.log('📦 Redis: Connecting...');
      });

      this.client.on('ready', () => {
        this.isConnected = true;
        console.log('✅ Redis: Connected and ready');
      });

      this.client.on('error', (err) => {
        console.error('❌ Redis Error:', err.message);
        this.stats.errors++;
      });

      this.client.on('close', () => {
        this.isConnected = false;
        console.log('🔌 Redis: Connection closed');
      });

      this.client.on('reconnecting', () => {
        console.log('🔄 Redis: Reconnecting...');
      });

      await this.client.connect();
      return true;
    } catch (error) {
      console.error('❌ Redis Connection Failed:', error.message);
      console.log('⚠️ Falling back to in-memory cache');
      this.isConnected = false;
      return false;
    }
  }

  // Get cache key with prefix
  getKey(prefix, id) {
    return `meetspace:${prefix}${id}`;
  }

  // Set cache with TTL
  async set(key, value, ttl = CACHE_CONFIG.TTL.MEDIUM) {
    try {
      const serialized = JSON.stringify(value);
      
      if (this.isConnected && this.client) {
        await this.client.setex(key, ttl, serialized);
        console.log(`📥 Cache SET: ${key} (TTL: ${ttl}s)`);
      } else {
        // Fallback to in-memory
        this.fallbackCache.set(key, {
          value: serialized,
          expiry: Date.now() + (ttl * 1000)
        });
      }
      return true;
    } catch (error) {
      console.error('❌ Cache SET Error:', error.message);
      this.stats.errors++;
      return false;
    }
  }

  // Get from cache
  async get(key) {
    try {
      let data = null;
      
      if (this.isConnected && this.client) {
        data = await this.client.get(key);
      } else {
        // Fallback to in-memory
        const cached = this.fallbackCache.get(key);
        if (cached && cached.expiry > Date.now()) {
          data = cached.value;
        } else {
          this.fallbackCache.delete(key);
        }
      }

      if (data) {
        this.stats.hits++;
        console.log(`✅ Cache HIT: ${key}`);
        return JSON.parse(data);
      }

      this.stats.misses++;
      console.log(`❌ Cache MISS: ${key}`);
      return null;
    } catch (error) {
      console.error('❌ Cache GET Error:', error.message);
      this.stats.errors++;
      this.stats.misses++;
      return null;
    }
  }

  // Delete from cache
  async del(key) {
    try {
      if (this.isConnected && this.client) {
        await this.client.del(key);
      } else {
        this.fallbackCache.delete(key);
      }
      console.log(`🗑️ Cache DEL: ${key}`);
      return true;
    } catch (error) {
      console.error('❌ Cache DEL Error:', error.message);
      return false;
    }
  }

  // Delete by pattern
  async delByPattern(pattern) {
    try {
      if (this.isConnected && this.client) {
        const keys = await this.client.keys(pattern);
        if (keys.length > 0) {
          await this.client.del(...keys);
          console.log(`🗑️ Cache DEL Pattern: ${pattern} (${keys.length} keys)`);
        }
      } else {
        // Fallback
        const regex = new RegExp(pattern.replace(/\*/g, '.*'));
        for (const key of this.fallbackCache.keys()) {
          if (regex.test(key)) {
            this.fallbackCache.delete(key);
          }
        }
      }
      return true;
    } catch (error) {
      console.error('❌ Cache DEL Pattern Error:', error.message);
      return false;
    }
  }

  // Invalidate user cache
  async invalidateUser(userId) {
    const pattern = `meetspace:${CACHE_CONFIG.PREFIX.USER}${userId}*`;
    await this.delByPattern(pattern);
  }

  // Invalidate meeting cache
  async invalidateMeeting(meetingId) {
    const pattern = `meetspace:${CACHE_CONFIG.PREFIX.MEETING}${meetingId}*`;
    await this.delByPattern(pattern);
  }

  // Invalidate analytics cache
  async invalidateAnalytics() {
    const pattern = `meetspace:${CACHE_CONFIG.PREFIX.ANALYTICS}*`;
    await this.delByPattern(pattern);
  }

  // Get or set pattern (cache-aside)
  async getOrSet(key, fetchFn, ttl = CACHE_CONFIG.TTL.MEDIUM) {
    // Try to get from cache
    const cached = await this.get(key);
    if (cached !== null) {
      return cached;
    }

    // Fetch fresh data
    const data = await fetchFn();
    
    // Cache it
    if (data !== null && data !== undefined) {
      await this.set(key, data, ttl);
    }

    return data;
  }

  // Hash operations for complex objects
  async hset(key, field, value) {
    try {
      if (this.isConnected && this.client) {
        await this.client.hset(key, field, JSON.stringify(value));
      }
      return true;
    } catch (error) {
      console.error('❌ Cache HSET Error:', error.message);
      return false;
    }
  }

  async hget(key, field) {
    try {
      if (this.isConnected && this.client) {
        const data = await this.client.hget(key, field);
        return data ? JSON.parse(data) : null;
      }
      return null;
    } catch (error) {
      console.error('❌ Cache HGET Error:', error.message);
      return null;
    }
  }

  async hgetall(key) {
    try {
      if (this.isConnected && this.client) {
        const data = await this.client.hgetall(key);
        if (data) {
          const parsed = {};
          for (const [k, v] of Object.entries(data)) {
            parsed[k] = JSON.parse(v);
          }
          return parsed;
        }
      }
      return null;
    } catch (error) {
      console.error('❌ Cache HGETALL Error:', error.message);
      return null;
    }
  }

  // Increment counter
  async incr(key) {
    try {
      if (this.isConnected && this.client) {
        return await this.client.incr(key);
      }
      return 0;
    } catch (error) {
      console.error('❌ Cache INCR Error:', error.message);
      return 0;
    }
  }

  // Set expiry
  async expire(key, ttl) {
    try {
      if (this.isConnected && this.client) {
        await this.client.expire(key, ttl);
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  // Get cache stats
  getStats() {
    const total = this.stats.hits + this.stats.misses;
    const hitRate = total > 0 ? ((this.stats.hits / total) * 100).toFixed(2) : 0;
    
    return {
      ...this.stats,
      hitRate: `${hitRate}%`,
      isConnected: this.isConnected,
      fallbackSize: this.fallbackCache.size
    };
  }

  // Health check
  async healthCheck() {
    try {
      if (this.isConnected && this.client) {
        const pong = await this.client.ping();
        return pong === 'PONG';
      }
      return false;
    } catch (error) {
      return false;
    }
  }

  // Close connection
  async disconnect() {
    if (this.client) {
      await this.client.quit();
      this.isConnected = false;
      console.log('🔌 Redis: Disconnected');
    }
  }
}

// Export singleton
const redisService = new RedisService();
module.exports = { redisService, CACHE_CONFIG };
