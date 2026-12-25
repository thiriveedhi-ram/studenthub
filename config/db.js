const mongoose = require('mongoose');

const DB_NAME = 'student_management';

/**
 * Connect to MongoDB Atlas using the URI from environment variables.
 * Never logs the raw connection string or credentials.
 */
async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri || !mongoUri.trim()) {
    throw new Error(
      'MONGODB_URI is missing. Please configure it in your local .env file.'
    );
  }

  await mongoose.connect(mongoUri.trim(), {
    dbName: DB_NAME,
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB connected successfully (database: ${DB_NAME})`);
}

module.exports = connectDB;
