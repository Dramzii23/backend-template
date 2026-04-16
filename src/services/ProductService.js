const ProductRepository = require('../repositories/ProductRepository');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');

class ProductService {
  /**
   * Create a new product
   */
  async create(data) {
    try {
      const product = await ProductRepository.create(data);
      logger.info('Product created', { id: product._id });
      return product;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to create product', 500);
    }
  }

  /**
   * Get all products
   */
  async getAll(filters = {}) {
    try {
      const products = await ProductRepository.findAll(filters);
      const total = await ProductRepository.count(filters);

      return {
        products,
        total,
        count: products.length,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch products', 500);
    }
  }

  /**
   * Get product by ID
   */
  async getById(id) {
    try {
      const product = await ProductRepository.findById(id);
      return product;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch product', 500);
    }
  }

  /**
   * Update a product
   */
  async update(id, data) {
    try {
      const product = await ProductRepository.update(id, data);
      logger.info('Product updated', { id });
      return product;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update product', 500);
    }
  }

  /**
   * Delete a product
   */
  async delete(id) {
    try {
      await ProductRepository.delete(id);
      logger.info('Product deleted', { id });
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to delete product', 500);
    }
  }
}

module.exports = new ProductService();
