const Product3 = require('../models/Product3');
const AppError = require('../utils/AppError');

class Product3Repository {
  /**
   * Create a new product3
   */
  async create(data) {
    try {
      const product3 = new Product3(data);
      await product3.save();
      return product3;
    } catch (error) {
      if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message,
        }));
        throw new AppError('Validation failed', 400, details);
      }
      throw new AppError('Failed to create product3', 500);
    }
  }

  /**
   * Find product3 by ID
   */
  async findById(id) {
    try {
      const product3 = await Product3.findById(id);
      if (!product3) {
        throw new AppError('Product3 not found', 404);
      }
      return product3;
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid product3 ID', 400);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch product3', 500);
    }
  }

  /**
   * Find all product3s with filters
   */
  async findAll(filters = {}) {
    try {
      const query = {};
      const product3s = await Product3.find(query)
        .sort({ createdAt: -1 })
        .limit(filters.limit || 50)
        .skip(filters.skip || 0);

      return product3s;
    } catch (error) {
      throw new AppError('Failed to fetch product3s', 500);
    }
  }

  /**
   * Count product3s
   */
  async count(filters = {}) {
    try {
      const query = {};
      return await Product3.countDocuments(query);
    } catch (error) {
      throw new AppError('Failed to count product3s', 500);
    }
  }

  /**
   * Update a product3
   */
  async update(id, updateData) {
    try {
      const product3 = await Product3.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      });

      if (!product3) {
        throw new AppError('Product3 not found', 404);
      }

      return product3;
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid product3 ID', 400);
      }
      if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message,
        }));
        throw new AppError('Validation failed', 400, details);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update product3', 500);
    }
  }

  /**
   * Delete a product3
   */
  async delete(id) {
    try {
      const product3 = await Product3.findByIdAndDelete(id);

      if (!product3) {
        throw new AppError('Product3 not found', 404);
      }

      return product3;
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid product3 ID', 400);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to delete product3', 500);
    }
  }
}

module.exports = new Product3Repository();
