const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const { appEvents, EVENTS } = require('../events/appEvents');

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Registers a new user account with a bcrypt-hashed password.
 * POST /api/auth/signup
 */
async function signup(req, res, next) {
  try {
    const { username, email, password, role } = req.body || {};

    if (!isNonEmptyString(username) || !isNonEmptyString(email) || !isNonEmptyString(password)) {
      return res.status(400).json({ message: 'Username, email, and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    if (role !== undefined && !['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role must be either user or admin' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim();

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
    });

    if (existingUser) {
      return res.status(409).json({ message: 'User with this email or username already exists' });
    }

    const user = await User.create({
      username: normalizedUsername,
      email: normalizedEmail,
      password,
      role: role || 'user',
    });

    appEvents.emit(EVENTS.USER_REGISTERED, {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
    });

    return res.status(201).json({
      message: 'User registered',
      id: user._id.toString(),
      username: user.username,
      email: user.email,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Authenticates an existing user, sets an HTTP cookie, and returns a signed JWT.
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const { email, username, password } = req.body || {};

    if ((!isNonEmptyString(email) && !isNonEmptyString(username)) || !isNonEmptyString(password)) {
      return res.status(400).json({ message: 'Email (or username) and password are required' });
    }

    const query = isNonEmptyString(email)
      ? { email: email.trim().toLowerCase() }
      : { username: username.trim() };

    const user = await User.findOne(query).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const payload = {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
    };

    const token = jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    });

    appEvents.emit(EVENTS.USER_LOGGED_IN, {
      id: payload.id,
      username: payload.username,
      role: payload.role,
    });

    return res.status(200).json({
      message: 'Login successful',
      token,
      user: payload,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Returns the authenticated user's profile.
 * GET /api/auth/me
 */
async function getProfile(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json({
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * Lists all registered users (admin only).
 * GET /api/auth/users
 */
async function listUsers(req, res, next) {
  try {
    const users = await User.find().sort({ createdAt: 1 });
    return res.status(200).json(users);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  signup,
  login,
  getProfile,
  listUsers,
};
