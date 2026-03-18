const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');

// ===========================================
// REFRESH TOKEN STORAGE
// ===========================================

// In production, use Redis for token storage
const refreshTokens = new Map();

// Refresh token configuration
const REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60 * 1000; // 7 days
const ACCESS_TOKEN_EXPIRY = '15m'; // 15 minutes
const REFRESH_TOKEN_ROTATION = true; // Rotate refresh tokens on use

// ===========================================
// TOKEN GENERATION
// ===========================================

const generateAccessToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
};

const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString('hex');
};

const createTokenPair = async (user) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken();
  
  // Store refresh token
  const tokenData = {
    userId: user._id.toString(),
    token: refreshToken,
    createdAt: Date.now(),
    expiresAt: Date.now() + REFRESH_TOKEN_EXPIRY,
    userAgent: '',
    ip: ''
  };
  
  // Store by token for lookup
  refreshTokens.set(refreshToken, tokenData);
  
  // Also store by user for management
  const userTokens = refreshTokens.get(`user:${user._id}`) || [];
  userTokens.push(refreshToken);
  
  // Limit to 5 active sessions per user
  if (userTokens.length > 5) {
    const oldToken = userTokens.shift();
    refreshTokens.delete(oldToken);
  }
  refreshTokens.set(`user:${user._id}`, userTokens);
  
  return {
    accessToken,
    refreshToken,
    accessTokenExpiry: Date.now() + 15 * 60 * 1000, // 15 minutes
    refreshTokenExpiry: Date.now() + REFRESH_TOKEN_EXPIRY
  };
};

// ===========================================
// TOKEN REFRESH
// ===========================================

const refreshAccessToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token is required'
      });
    }
    
    // Look up the refresh token
    const tokenData = refreshTokens.get(refreshToken);
    
    if (!tokenData) {
      return res.status(401).json({
        success: false,
        error: 'Invalid refresh token'
      });
    }
    
    // Check if expired
    if (Date.now() > tokenData.expiresAt) {
      refreshTokens.delete(refreshToken);
      return res.status(401).json({
        success: false,
        error: 'Refresh token expired'
      });
    }
    
    // Get the user
    const user = await User.findById(tokenData.userId);
    
    if (!user) {
      refreshTokens.delete(refreshToken);
      return res.status(401).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Check if user is blocked
    if (user.status === 'blocked') {
      // Revoke all user tokens
      revokeUserTokens(user._id);
      return res.status(401).json({
        success: false,
        error: 'Account has been blocked'
      });
    }
    
    // Generate new access token
    const newAccessToken = generateAccessToken(user);
    
    let newRefreshToken = refreshToken;
    let newRefreshTokenExpiry = tokenData.expiresAt;
    
    // Rotate refresh token if enabled
    if (REFRESH_TOKEN_ROTATION) {
      // Delete old token
      refreshTokens.delete(refreshToken);
      
      // Create new refresh token
      newRefreshToken = generateRefreshToken();
      newRefreshTokenExpiry = Date.now() + REFRESH_TOKEN_EXPIRY;
      
      const newTokenData = {
        userId: user._id.toString(),
        token: newRefreshToken,
        createdAt: Date.now(),
        expiresAt: newRefreshTokenExpiry,
        userAgent: req.headers['user-agent'],
        ip: req.ip
      };
      
      refreshTokens.set(newRefreshToken, newTokenData);
      
      // Update user's token list
      const userTokens = refreshTokens.get(`user:${user._id}`) || [];
      const tokenIndex = userTokens.indexOf(refreshToken);
      if (tokenIndex > -1) {
        userTokens[tokenIndex] = newRefreshToken;
      } else {
        userTokens.push(newRefreshToken);
      }
      refreshTokens.set(`user:${user._id}`, userTokens);
    }
    
    res.json({
      success: true,
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      accessTokenExpiry: Date.now() + 15 * 60 * 1000,
      refreshTokenExpiry: newRefreshTokenExpiry
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to refresh token'
    });
  }
};

// ===========================================
// TOKEN REVOCATION
// ===========================================

const revokeRefreshToken = (refreshToken) => {
  const tokenData = refreshTokens.get(refreshToken);
  
  if (tokenData) {
    // Remove from user's token list
    const userTokens = refreshTokens.get(`user:${tokenData.userId}`) || [];
    const tokenIndex = userTokens.indexOf(refreshToken);
    if (tokenIndex > -1) {
      userTokens.splice(tokenIndex, 1);
      refreshTokens.set(`user:${tokenData.userId}`, userTokens);
    }
    
    // Delete the token
    refreshTokens.delete(refreshToken);
  }
};

const revokeUserTokens = (userId) => {
  const userTokens = refreshTokens.get(`user:${userId}`) || [];
  
  // Delete all user's tokens
  for (const token of userTokens) {
    refreshTokens.delete(token);
  }
  
  // Clear user's token list
  refreshTokens.delete(`user:${userId}`);
};

const logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    
    if (refreshToken) {
      revokeRefreshToken(refreshToken);
    }
    
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to logout'
    });
  }
};

const logoutAll = async (req, res) => {
  try {
    const userId = req.user.id;
    revokeUserTokens(userId);
    
    res.json({
      success: true,
      message: 'Logged out from all devices'
    });
  } catch (error) {
    console.error('Logout all error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to logout from all devices'
    });
  }
};

// ===========================================
// ACTIVE SESSIONS
// ===========================================

const getActiveSessions = async (req, res) => {
  try {
    const userId = req.user.id;
    const userTokens = refreshTokens.get(`user:${userId}`) || [];
    
    const sessions = userTokens.map(token => {
      const tokenData = refreshTokens.get(token);
      return {
        createdAt: tokenData?.createdAt,
        userAgent: tokenData?.userAgent,
        ip: tokenData?.ip,
        isCurrent: token === req.body.currentToken
      };
    }).filter(Boolean);
    
    res.json({
      success: true,
      sessions
    });
  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get active sessions'
    });
  }
};

// ===========================================
// TOKEN CLEANUP
// ===========================================

const cleanupExpiredTokens = () => {
  const now = Date.now();
  
  for (const [key, value] of refreshTokens.entries()) {
    // Skip user token lists
    if (key.startsWith('user:')) continue;
    
    if (value.expiresAt && now > value.expiresAt) {
      // Remove from user's token list
      const userTokens = refreshTokens.get(`user:${value.userId}`) || [];
      const tokenIndex = userTokens.indexOf(key);
      if (tokenIndex > -1) {
        userTokens.splice(tokenIndex, 1);
        refreshTokens.set(`user:${value.userId}`, userTokens);
      }
      
      // Delete expired token
      refreshTokens.delete(key);
    }
  }
};

// Run cleanup every hour
setInterval(cleanupExpiredTokens, 60 * 60 * 1000);

// ===========================================
// EXPORTS
// ===========================================

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  createTokenPair,
  refreshAccessToken,
  revokeRefreshToken,
  revokeUserTokens,
  logout,
  logoutAll,
  getActiveSessions
};
