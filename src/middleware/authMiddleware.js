const jwt = require('jsonwebtoken');
const env = require('../config/env');

/**
 * Parses a raw Cookie header string into a key-value map.
 * @param {string|undefined} cookieHeader
 * @returns {Record<string, string>}
 */
function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== 'string') {
    return cookies;
  }

  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex === -1) continue;

    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!key) continue;

    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }

  return cookies;
}

/**
 * Extracts a JWT from Authorization Bearer header, custom token headers, or cookies.
 * @param {Record<string, string|string[]|undefined>} headers
 * @returns {string|null}
 */
function extractTokenFromHeaders(headers = {}) {
  const authHeader = headers.authorization;
  if (typeof authHeader === 'string') {
    const [scheme, credentials] = authHeader.split(' ');
    if (scheme && scheme.toLowerCase() === 'bearer' && credentials) {
      return credentials.trim();
    }
  }

  const directToken = headers.token || headers['x-access-token'];
  if (typeof directToken === 'string' && directToken.trim()) {
    return directToken.trim();
  }

  const cookies = parseCookies(headers.cookie);
  if (cookies.token) {
    return cookies.token;
  }

  return null;
}

/**
 * Verifies a JWT string and returns the decoded user payload.
 * @param {string} token
 * @returns {{ id: string, username: string, email: string, role: string }}
 */
function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

/**
 * Express middleware that requires a valid JWT before allowing access.
 */
function authenticate(req, res, next) {
  const token = extractTokenFromHeaders(req.headers);

  if (!token) {
    return res.status(403).json({ message: 'No token provided' });
  }

  try {
    const decoded = verifyAccessToken(token);
    req.user = {
      id: decoded.id,
      username: decoded.username,
      email: decoded.email,
      role: decoded.role,
    };
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' });
    }
    return res.status(401).json({ message: 'Invalid token' });
  }
}

module.exports = {
  authenticate,
  extractTokenFromHeaders,
  verifyAccessToken,
};
