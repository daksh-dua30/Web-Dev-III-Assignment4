const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the provided connection URI.
 * @param {string} uri
 */
async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }

  const maskedTarget = uri.replace(/\/\/([^@/]+)@/, '//***@');
  await mongoose.connect(uri);
  console.log(`[db] Connected to MongoDB (${maskedTarget})`);
}

module.exports = { connectDB };
