const { redisService, CACHE_CONFIG } = require('../services/redisService');

// Get cache statistics
const getCacheStats = async (req, res) => {
  try {
    const stats = redisService.getStats();
    const isHealthy = await redisService.healthCheck();
    
    res.json({
      success: true,
      data: {
        ...stats,
        isHealthy,
        config: {
          ttl: CACHE_CONFIG.TTL,
          prefixes: Object.keys(CACHE_CONFIG.PREFIX)
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get cache stats',
      error: error.message
    });
  }
};

// Clear all cache
const clearAllCache = async (req, res) => {
  try {
    await redisService.delByPattern('meetspace:*');
    
    res.json({
      success: true,
      message: 'All cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to clear cache',
      error: error.message
    });
  }
};

// Clear cache by type
const clearCacheByType = async (req, res) => {
  try {
    const { type } = req.params;
    const prefix = CACHE_CONFIG.PREFIX[type.toUpperCase()];
    
    if (!prefix) {
      return res.status(400).json({
        success: false,
        message: 'Invalid cache type'
      });
    }
    
    await redisService.delByPattern(`meetspace:${prefix}*`);
    
    res.json({
      success: true,
      message: `Cache cleared for type: ${type}`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to clear cache',
      error: error.message
    });
  }
};

// Clear specific key
const clearCacheKey = async (req, res) => {
  try {
    const { key } = req.params;
    
    await redisService.del(key);
    
    res.json({
      success: true,
      message: `Cache key deleted: ${key}`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete cache key',
      error: error.message
    });
  }
};

// Warm up cache
const warmUpCache = async (req, res) => {
  try {
    const User = require('../models/User');
    const Meeting = require('../models/Meeting');
    
    // Cache active user counts
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ 
      lastActive: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });
    
    await redisService.set(
      `meetspace:${CACHE_CONFIG.PREFIX.ANALYTICS}users:total`,
      { total: totalUsers, active: activeUsers },
      CACHE_CONFIG.TTL.MEDIUM
    );
    
    // Cache meeting counts
    const totalMeetings = await Meeting.countDocuments();
    const activeMeetings = await Meeting.countDocuments({ status: 'ongoing' });
    
    await redisService.set(
      `meetspace:${CACHE_CONFIG.PREFIX.ANALYTICS}meetings:total`,
      { total: totalMeetings, active: activeMeetings },
      CACHE_CONFIG.TTL.SHORT
    );
    
    res.json({
      success: true,
      message: 'Cache warmed up successfully',
      cached: {
        users: { total: totalUsers, active: activeUsers },
        meetings: { total: totalMeetings, active: activeMeetings }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to warm up cache',
      error: error.message
    });
  }
};

// Health check
const healthCheck = async (req, res) => {
  try {
    const isHealthy = await redisService.healthCheck();
    const stats = redisService.getStats();
    
    res.status(isHealthy ? 200 : 503).json({
      success: isHealthy,
      status: isHealthy ? 'healthy' : 'unhealthy',
      connection: stats.isConnected ? 'connected' : 'disconnected',
      fallbackActive: !stats.isConnected,
      stats: {
        hits: stats.hits,
        misses: stats.misses,
        hitRate: stats.hitRate
      }
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: 'error',
      error: error.message
    });
  }
};

module.exports = {
  getCacheStats,
  clearAllCache,
  clearCacheByType,
  clearCacheKey,
  warmUpCache,
  healthCheck
};
