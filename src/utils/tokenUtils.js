const jwt = require('jsonwebtoken');
const config = require('../config');

// Generate JWT tokens
const generateAccessToken = (userId, role) => {
  return jwt.sign(
    {
      userId,
      role,
    },
    config.jwtSecret,
    {
      expiresIn: config.jwtExpire,
    }
  );
};

const generateRefreshToken = (userId) => {
  return jwt.sign(
    {
      userId,
    },
    config.jwtRefreshSecret,
    {
      expiresIn: config.jwtRefreshExpire,
    }
  );
};

// Generate both tokens
const generateTokens = (userId, role) => {
  return {
    accessToken: generateAccessToken(userId, role),
    refreshToken: generateRefreshToken(userId),
  };
};

// Verify refresh token
const verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, config.jwtRefreshSecret);
  } catch (error) {
    return null;
  }
};

// Password strength checker
const isPasswordStrong = (password) => {
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasMinLength = password.length >= 6;

  return hasUpperCase && hasLowerCase && hasNumbers && hasMinLength;
};

// Format response
const formatResponse = (success, message, data = null, errorCode = null) => {
  const response = {
    success,
    message,
  };

  if (data !== null) {
    response.data = data;
  }

  if (errorCode) {
    response.errorCode = errorCode;
  }

  return response;
};

// Pagination helper
const getPaginationParams = (page = 1, limit = 10) => {
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(limit) || 10));
  const skip = (pageNum - 1) * limitNum;

  return { page: pageNum, limit: limitNum, skip };
};

// Calculate attendance percentage
const calculateAttendancePercentage = (presentDays, totalDays) => {
  if (totalDays === 0) return 0;
  return Math.round((presentDays / totalDays) * 100);
};

// Calculate membership days
const calculateMembershipDays = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  return Math.ceil((end - start) / (1000 * 60 * 60 * 24));
};

// Check if subscription is active
const isSubscriptionActive = (expiryDate, status) => {
  return status === 'active' && new Date(expiryDate) > new Date();
};

// Get subscription status
const getSubscriptionStatus = (expiryDate) => {
  const now = new Date();
  const expiry = new Date(expiryDate);
  const daysUntilExpiry = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));

  if (expiry <= now) {
    return { status: 'expired', daysRemaining: 0 };
  } else if (daysUntilExpiry <= 7) {
    return { status: 'expiring_soon', daysRemaining: daysUntilExpiry };
  }
  return { status: 'active', daysRemaining: daysUntilExpiry };
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  generateTokens,
  verifyRefreshToken,
  isPasswordStrong,
  formatResponse,
  getPaginationParams,
  calculateAttendancePercentage,
  calculateMembershipDays,
  isSubscriptionActive,
  getSubscriptionStatus,
};
