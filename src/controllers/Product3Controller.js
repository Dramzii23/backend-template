const Product3Service = require('../services/Product3Service');
const { sendSuccess } = require('../utils/responses');

class Product3Controller {
  /**
   * POST /api/product3s
   * Create a new product3
   */
  async create(req, res, next) {
    try {
      const product3 = await Product3Service.create(req.body);
      sendSuccess(res, product3, 'Product3 created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/product3s
   * Get all product3s
   */
  async getAll(req, res, next) {
    try {
      const { limit = 50, skip = 0 } = req.query;
      const filters = {
        limit: parseInt(limit),
        skip: parseInt(skip),
      };

      const result = await Product3Service.getAll(filters);
      sendSuccess(res, result.product3s, 'Product3s retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/product3s/:id
   * Get product3 by ID
   */
  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const product3 = await Product3Service.getById(id);
      sendSuccess(res, product3, 'Product3 retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/product3s/:id
   * Update a product3
   */
  async update(req, res, next) {
    try {
      const { id } = req.params;
      const product3 = await Product3Service.update(id, req.body);
      sendSuccess(res, product3, 'Product3 updated successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/product3s/:id
   * Delete a product3
   */
  async delete(req, res, next) {
    try {
      const { id } = req.params;
      await Product3Service.delete(id);
      sendSuccess(res, { id }, 'Product3 deleted successfully', 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new Product3Controller();
