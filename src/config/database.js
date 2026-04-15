const mongoose = require('mongoose');
const logger = require('./logger');

/**
 * Connect to MongoDB with retry logic
 * Implements exponential backoff for connection failures
 */
const connectDB = async () => {
  const maxRetries = 5;
  let retries = 0;

  const connect = async () => {
    try {
      const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/backend-template';
      
      await mongoose.connect(mongoUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      });

      logger.info(`MongoDB connected successfully to ${mongoUri}`);
      return true;
    } catch (error) {
      retries++;
      const delay = Math.min(1000 * Math.pow(2, retries), 30000); // Exponential backoff, max 30s

      if (retries < maxRetries) {
        logger.warn(
          `MongoDB connection failed (attempt ${retries}/${maxRetries}). Retrying in ${delay}ms...`,
          { error: error.message }
        );
        await new Promise(resolve => setTimeout(resolve, delay));
        return connect();
      } else {
        logger.error('MongoDB connection failed after maximum retries', {
          error: error.message,
          retries: maxRetries,
        });
        throw error;
      }
    }
  };

  return connect();
};

/**
 * Disconnect from MongoDB gracefully
 */
const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected successfully');
  } catch (error) {
    logger.error('Error disconnecting from MongoDB', { error: error.message });
    throw error;
  }
};

/**
 * Get MongoDB connection status
 */
const getConnectionStatus = () => {
  return mongoose.connection.readyState === 1;
};

module.exports = {
  connectDB,
  disconnectDB,
  getConnectionStatus,
};
