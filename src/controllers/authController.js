const User = require('../models/User');
const ApiResponse = require('../utils/apiResponse');
const { generateToken } = require('../middleware/auth');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

/**
 * Register a new user
 * POST /api/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { email, password, name } = req.body;

  // Check if user exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return ApiResponse.badRequest(res, 'Email already registered');
  }

  const user = await User.create({ email, password, name });
  const token = generateToken(user._id);

  ApiResponse.created(res, 'User registered successfully', {
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    token,
  });
});

/**
 * Login user
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return ApiResponse.unauthorized(res, 'Invalid email or password');
  }

  if (!user.isActive) {
    return ApiResponse.unauthorized(res, 'Account is deactivated');
  }

  const token = generateToken(user._id);

  ApiResponse.success(res, 'Login successful', {
    user: {
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    token,
  });
});

/**
 * Get current user profile
 * GET /api/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  ApiResponse.success(res, 'User profile retrieved', { user: req.user });
});

/**
 * Update password
 * PUT /api/auth/password
 */
const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.comparePassword(currentPassword))) {
    return ApiResponse.badRequest(res, 'Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  const token = generateToken(user._id);

  ApiResponse.success(res, 'Password updated successfully', { token });
});

/**
 * Create admin user (internal use)
 */
const createAdmin = async () => {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) return;

  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      email: adminEmail,
      password: adminPassword,
      name: 'Admin',
      role: 'admin',
    });
    console.log('Admin user created');
  }
};

module.exports = {
  register,
  login,
  getMe,
  updatePassword,
  createAdmin,
};