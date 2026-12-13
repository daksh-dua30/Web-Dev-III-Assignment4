const path = require('path');
const dotenv = require('dotenv');

const envPath = path.resolve(__dirname, '../../.env');
dotenv.config({ path: envPath, override: true });

const port = Number(process.env.PORT) || 5000;
const mongodbUri = process.env.MONGODB_URI;
const jwtSecret = process.env.JWT_SECRET;
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '1d';
const bcryptSaltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
const corsOrigin = process.env.CORS_ORIGIN || '*';

function validateEnv() {
  const missing = [];
  if (!mongodbUri) missing.push('MONGODB_URI');
  if (!jwtSecret) missing.push('JWT_SECRET');

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. Copy .env.example to .env and configure them.`
    );
  }
}

module.exports = {
  port,
  mongodbUri,
  jwtSecret,
  jwtExpiresIn,
  bcryptSaltRounds,
  corsOrigin,
  validateEnv,
};
