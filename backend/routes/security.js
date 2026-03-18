const express = require('express');
const router = express.Router();
const { auth, adminAuth } = require('../middleware/auth');
const { refreshAccessToken, logout, logoutAll, getActiveSessions } = require('../middleware/refreshToken');
const { getCSRFToken, authLimiter } = require('../middleware/security');

// ===========================================
// CSRF TOKEN
// ===========================================

// Get CSRF token
router.get('/csrf-token', getCSRFToken);

// ===========================================
// TOKEN MANAGEMENT
// ===========================================

// Refresh access token
router.post('/refresh-token', authLimiter, refreshAccessToken);

// Logout (single device)
router.post('/logout', auth, logout);

// Logout from all devices
router.post('/logout-all', auth, logoutAll);

// Get active sessions
router.get('/sessions', auth, getActiveSessions);

// ===========================================
// SECURITY STATUS (Admin only)
// ===========================================

router.get('/status', auth, adminAuth, async (req, res) => {
  try {
    const securityStatus = {
      https: req.secure || req.headers['x-forwarded-proto'] === 'https',
      cors: true,
      rateLimiting: true,
      helmet: true,
      xssProtection: true,
      csrfProtection: true,
      mongoSanitization: true,
      inputValidation: true,
      jwtAuth: true
    };

    res.json({
      success: true,
      security: securityStatus
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to get security status'
    });
  }
});

module.exports = router;
