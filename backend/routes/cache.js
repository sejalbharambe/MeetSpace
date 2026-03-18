const express = require('express');
const router = express.Router();
const { auth, adminAuth, superAdminAuth } = require('../middleware/auth');
const cacheController = require('../controllers/cacheController');

// All routes require admin access
router.use(auth, adminAuth);

// Get cache statistics
router.get('/stats', cacheController.getCacheStats);

// Health check
router.get('/health', cacheController.healthCheck);

// Clear all cache (super admin only)
router.delete('/clear-all', superAdminAuth, cacheController.clearAllCache);

// Clear cache by type
router.delete('/clear/:type', cacheController.clearCacheByType);

// Clear specific key
router.delete('/key/:key', cacheController.clearCacheKey);

// Warm up cache
router.post('/warm-up', cacheController.warmUpCache);

module.exports = router;
