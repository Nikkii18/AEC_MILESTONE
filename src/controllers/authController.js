const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');
const { formatResponse, generateTokens, isPasswordStrong } = require('../utils/tokenUtils');
const config = require('../config');

// Register user
const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, phone, password, role = 'member' } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
  if (existingUser) {
    return res.status(400).json(
      formatResponse(false, 'Email or phone already registered', null, 'USER_EXISTS')
    );
  }

  // Check password strength
  if (!isPasswordStrong(password)) {
    return res.status(400).json(
      formatResponse(
        false,
        'Password must contain uppercase, lowercase, and numbers',
        null,
        'WEAK_PASSWORD'
      )
    );
  }

  // Create new user
  const user = new User({
    firstName,
    lastName,
    email,
    phone,
    password,
    role,
    status: 'active',
    isVerified: true, // In production, send verification email
  });

  await user.save();

  // Generate tokens
  const { accessToken, refreshToken } = generateTokens(user._id, user.role);

  // Save refresh token to database
  user.refreshTokens.push({
    token: refreshToken,
  });
  await user.save();

  // Return response
  res.status(201).json(
    formatResponse(true, 'User registered successfully', {
      user: user.toJSON(),
      accessToken,
      refreshToken,
    })
  );
});

// Login user
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user and include password field
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    return res.status(401).json(
      formatResponse(false, 'Invalid email or password', null, 'INVALID_CREDENTIALS')
    );
  }

  // Check if user is blocked
  if (user.status === 'blocked') {
    return res.status(403).json(
      formatResponse(false, 'Your account is blocked', null, 'ACCOUNT_BLOCKED')
    );
  }

  // Verify password
  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    return res.status(401).json(
      formatResponse(false, 'Invalid email or password', null, 'INVALID_CREDENTIALS')
    );
  }

  // Generate tokens
  const { accessToken, refreshToken } = generateTokens(user._id, user.role);

  // Update last login
  user.lastLogin = new Date();

  // Save refresh token
  user.refreshTokens.push({
    token: refreshToken,
  });

  // Keep only last 5 refresh tokens
  if (user.refreshTokens.length > 5) {
    user.refreshTokens.shift();
  }

  await user.save();

  res.json(
    formatResponse(true, 'Login successful', {
      user: user.toJSON(),
      accessToken,
      refreshToken,
    })
  );
});

// Refresh access token
const refreshAccessToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json(
      formatResponse(false, 'Refresh token is required', null, 'NO_REFRESH_TOKEN')
    );
  }

  // Find user with this refresh token
  const user = await User.findOne({
    'refreshTokens.token': refreshToken,
  }).select('+refreshTokens');

  if (!user) {
    return res.status(401).json(
      formatResponse(false, 'Invalid refresh token', null, 'INVALID_REFRESH_TOKEN')
    );
  }

  // Generate new access token
  const newAccessToken = require('../utils/tokenUtils').generateAccessToken(
    user._id,
    user.role
  );

  res.json(
    formatResponse(true, 'Access token refreshed', {
      accessToken: newAccessToken,
    })
  );
});

// Logout user
const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const userId = req.user.userId;

  if (refreshToken) {
    // Remove specific refresh token
    await User.findByIdAndUpdate(userId, {
      $pull: { refreshTokens: { token: refreshToken } },
    });
  } else {
    // Remove all refresh tokens (logout from all devices)
    await User.findByIdAndUpdate(userId, {
      refreshTokens: [],
    });
  }

  res.json(formatResponse(true, 'Logout successful'));
});

// Get current user
const getCurrentUser = asyncHandler(async (req, res) => {
  const userId = req.user.userId;

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json(
      formatResponse(false, 'User not found', null, 'USER_NOT_FOUND')
    );
  }

  res.json(formatResponse(true, 'User details retrieved', { user: user.toJSON() }));
});

// Update user profile
const updateProfile = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const { firstName, lastName, phone, address, profilePicture } = req.body;

  const user = await User.findByIdAndUpdate(
    userId,
    {
      firstName,
      lastName,
      phone,
      address,
      profilePicture,
    },
    { new: true, runValidators: true }
  );

  if (!user) {
    return res.status(404).json(
      formatResponse(false, 'User not found', null, 'USER_NOT_FOUND')
    );
  }

  res.json(formatResponse(true, 'Profile updated successfully', { user: user.toJSON() }));
});

// Change password
const changePassword = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const { oldPassword, newPassword } = req.body;

  const user = await User.findById(userId).select('+password');

  if (!user) {
    return res.status(404).json(
      formatResponse(false, 'User not found', null, 'USER_NOT_FOUND')
    );
  }

  // Verify old password
  const isPasswordValid = await user.comparePassword(oldPassword);

  if (!isPasswordValid) {
    return res.status(401).json(
      formatResponse(false, 'Current password is incorrect', null, 'INVALID_PASSWORD')
    );
  }

  // Check new password strength
  if (!isPasswordStrong(newPassword)) {
    return res.status(400).json(
      formatResponse(
        false,
        'New password must contain uppercase, lowercase, and numbers',
        null,
        'WEAK_PASSWORD'
      )
    );
  }

  // Update password
  user.password = newPassword;
  await user.save();

  res.json(formatResponse(true, 'Password changed successfully'));
});

module.exports = {
  register,
  login,
  refreshAccessToken,
  logout,
  getCurrentUser,
  updateProfile,
  changePassword,
};
