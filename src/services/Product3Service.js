const Product3Repository = require('../repositories/Product3Repository');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');

class Product3Service {
  /**
   * Create a new product3
   */
  async create(data) {
    try {
      const product3 = await Product3Repository.create(data);
      logger.info('Product3 created', { id: product3._id });
      return product3;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to create product3', 500);
    }
  }

  /**
   * Get all product3s
   */
  async getAll(filters = {}) {
    try {
      const product3s = await Product3Repository.findAll(filters);
      const total = await Product3Repository.count(filters);

      return {
        product3s,
        total,
        count: product3s.length,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch product3s', 500);
    }
  }

  /**
   * Get product3 by ID
   */
  async getById(id) {
    try {
      const product3 = await Product3Repository.findById(id);
      return product3;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch product3', 500);
    }
  }

  /**
   * Update a product3
   */
  async update(id, data) {
    try {
      const product3 = await Product3Repository.update(id, data);
      logger.info('Product3 updated', { id });
      return product3;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update product3', 500);
    }
  }

  /**
   * Delete a product3
   */
  async delete(id) {
    try {
      await Product3Repository.delete(id);
      logger.info('Product3 deleted', { id });
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to delete product3', 500);
    }
  }
}

module.exports = new Product3Service();
