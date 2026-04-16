const Product = require('../models/Product');
const AppError = require('../utils/AppError');

class ProductRepository {
  /**
   * Create a new product
   */
  async create(data) {
    try {
      const product = new Product(data);
      await product.save();
      return product;
    } catch (error) {
      if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message,
        }));
        throw new AppError('Validation failed', 400, details);
      }
      throw new AppError('Failed to create product', 500);
    }
  }

  /**
   * Find product by ID
   */
  async findById(id) {
    try {
      const product = await Product.findById(id);
      if (!product) {
        throw new AppError('Product not found', 404);
      }
      return product;
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid product ID', 400);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch product', 500);
    }
  }

  /**
   * Find all products with filters
   */
  async findAll(filters = {}) {
    try {
      const query = {};
      const products = await Product.find(query)
        .sort({ createdAt: -1 })
        .limit(filters.limit || 50)
        .skip(filters.skip || 0);

      return products;
    } catch (error) {
      throw new AppError('Failed to fetch products', 500);
    }
  }

  /**
   * Count products
   */
  async count(filters = {}) {
    try {
      const query = {};
      return await Product.countDocuments(query);
    } catch (error) {
      throw new AppError('Failed to count products', 500);
    }
  }

  /**
   * Update a product
   */
  async update(id, updateData) {
    try {
      const product = await Product.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true,
      });

      if (!product) {
        throw new AppError('Product not found', 404);
      }

      return product;
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid product ID', 400);
      }
      if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message,
        }));
        throw new AppError('Validation failed', 400, details);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update product', 500);
    }
  }

  /**
   * Delete a product
   */
  async delete(id) {
    try {
      const product = await Product.findByIdAndDelete(id);

      if (!product) {
        throw new AppError('Product not found', 404);
      }

      return product;
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid product ID', 400);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to delete product', 500);
    }
  }
}

module.exports = new ProductRepository();
