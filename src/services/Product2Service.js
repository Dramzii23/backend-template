const Product2Repository = require('../repositories/Product2Repository');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');

class Product2Service {
  /**
   * Create a new product2
   */
  async create(data) {
    try {
      const product2 = await Product2Repository.create(data);
      logger.info('Product2 created', { id: product2._id });
      return product2;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to create product2', 500);
    }
  }

  /**
   * Get all product2s
   */
  async getAll(filters = {}) {
    try {
      const product2s = await Product2Repository.findAll(filters);
      const total = await Product2Repository.count(filters);

      return {
        product2s,
        total,
        count: product2s.length,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch product2s', 500);
    }
  }

  /**
   * Get product2 by ID
   */
  async getById(id) {
    try {
      const product2 = await Product2Repository.findById(id);
      return product2;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch product2', 500);
    }
  }

  /**
   * Update a product2
   */
  async update(id, data) {
    try {
      const product2 = await Product2Repository.update(id, data);
      logger.info('Product2 updated', { id });
      return product2;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update product2', 500);
    }
  }

  /**
   * Delete a product2
   */
  async delete(id) {
    try {
      await Product2Repository.delete(id);
      logger.info('Product2 deleted', { id });
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to delete product2', 500);
    }
  }
}

module.exports = new Product2Service();
