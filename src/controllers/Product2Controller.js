const Product2Service = require('../services/Product2Service');
const { sendSuccess } = require('../utils/responses');

class Product2Controller {
  /**
   * POST /api/product2s
   * Create a new product2
   */
  async create(req, res, next) {
    try {
      const product2 = await Product2Service.create(req.body);
      sendSuccess(res, product2, 'Product2 created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/product2s
   * Get all product2s
   */
  async getAll(req, res, next) {
    try {
      const { limit = 50, skip = 0 } = req.query;
      const filters = {
        limit: parseInt(limit),
        skip: parseInt(skip),
      };

      const result = await Product2Service.getAll(filters);
      sendSuccess(res, result.product2s, 'Product2s retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/product2s/:id
   * Get product2 by ID
   */
  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const product2 = await Product2Service.getById(id);
      sendSuccess(res, product2, 'Product2 retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/product2s/:id
   * Update a product2
   */
  async update(req, res, next) {
    try {
      const { id } = req.params;
      const product2 = await Product2Service.update(id, req.body);
      sendSuccess(res, product2, 'Product2 updated successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/product2s/:id
   * Delete a product2
   */
  async delete(req, res, next) {
    try {
      const { id } = req.params;
      await Product2Service.delete(id);
      sendSuccess(res, { id }, 'Product2 deleted successfully', 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new Product2Controller();
