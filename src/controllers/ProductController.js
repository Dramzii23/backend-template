const ProductService = require('../services/ProductService');
const { sendSuccess } = require('../utils/responses');

class ProductController {
  /**
   * POST /api/products
   * Create a new product
   */
  async create(req, res, next) {
    try {
      const product = await ProductService.create(req.body);
      sendSuccess(res, product, 'Product created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/products
   * Get all products
   */
  async getAll(req, res, next) {
    try {
      const { limit = 50, skip = 0 } = req.query;
      const filters = {
        limit: parseInt(limit),
        skip: parseInt(skip),
      };

      const result = await ProductService.getAll(filters);
      sendSuccess(res, result.products, 'Products retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/products/:id
   * Get product by ID
   */
  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const product = await ProductService.getById(id);
      sendSuccess(res, product, 'Product retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/products/:id
   * Update a product
   */
  async update(req, res, next) {
    try {
      const { id } = req.params;
      const product = await ProductService.update(id, req.body);
      sendSuccess(res, product, 'Product updated successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/products/:id
   * Delete a product
   */
  async delete(req, res, next) {
    try {
      const { id } = req.params;
      await ProductService.delete(id);
      sendSuccess(res, { id }, 'Product deleted successfully', 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ProductController();
