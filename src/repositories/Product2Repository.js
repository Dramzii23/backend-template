const Product2 = require('../models/Product2');
const AppError = require('../utils/AppError');

class Product2Repository {
  /**
   * Create a new product2
   */
  async create(data) {
    try {
      const product2 = new Product2(data);
      await product2.save();
      return product2;
    } catch (error) {
      if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message,
        }));
        throw new AppError('Validation failed', 400, details);
      }
      throw new AppError('Failed to create product2', 500);
    }
  }

  /**
   * Find product2 by ID
   */
  async findById(id) {
    try {
      const product2 = await Product2.findById(id);
      if (!product2) {
        throw new AppError('Product2 not found', 404);
      }
      return product2;
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid product2 ID', 400);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch product2', 500);
    }
  }

  /**
   * Find all product2s with filters
   */
  async findAll(filters = {}) {
    try {
      const query = {};
      const product2s = await Product2.find(query)
        .sort({ createdAt: -1 })
        .limit(filters.limit || 50)
        .skip(filters.skip || 0);

      return product2s;
    } catch (error) {
      throw new AppError('Failed to fetch product2s', 500);
    }
  }

  /**
   * Count product2s
   */
  async count(filters = {}) {
    try {
      const query = {};
      return await Product2.countDocuments(query);
    } catch (error) {
      throw new AppError('Failed to count product2s', 500);
    }
  }

  /**
   * Update a product2
   */
  async update(id, updateData) {
    try {
      const product2 = await Product2.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      });

      if (!product2) {
        throw new AppError('Product2 not found', 404);
      }

      return product2;
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid product2 ID', 400);
      }
      if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message,
        }));
        throw new AppError('Validation failed', 400, details);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update product2', 500);
    }
  }

  /**
   * Delete a product2
   */
  async delete(id) {
    try {
      const product2 = await Product2.findByIdAndDelete(id);

      if (!product2) {
        throw new AppError('Product2 not found', 404);
      }

      return product2;
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid product2 ID', 400);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to delete product2', 500);
    }
  }
}

module.exports = new Product2Repository();
