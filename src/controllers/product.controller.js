const productService = require('../services/product.service');

/**
 * Controller to handle product endpoints.
 */
class ProductController {
  /**
   * GET /products
   * Fetches paginated products.
   */
  async getProducts(req, res) {
    try {
      let { limit, category, cursorUpdatedAt, cursorId } = req.query;

      // Parse and validate limit
      limit = parseInt(limit, 10);
      if (isNaN(limit) || limit <= 0) {
        limit = 20;
      } else if (limit > 100) {
        limit = 100;
      }

      // Parse cursorId
      if (cursorId) {
        cursorId = parseInt(cursorId, 10);
        if (isNaN(cursorId)) {
          cursorId = undefined;
        }
      }

      const result = await productService.getProducts({
        limit,
        category,
        cursorUpdatedAt,
        cursorId
      });

      return res.status(200).json(result);
    } catch (error) {
      console.error('Error fetching products:', error);
      return res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  /**
   * POST /products/simulate-insert
   * Simulates inserting new products to test real-time pagination concurrency.
   */
  async simulateInsert(req, res) {
    try {
      const count = parseInt(req.body.count || 50, 10);
      const inserted = await productService.createSimulatedProducts(count);
      return res.status(201).json({
        message: `Successfully inserted ${inserted.length} simulated products.`,
        insertedCount: inserted.length,
        newestProducts: inserted.slice(0, 5) // Return top 5 for inspection
      });
    } catch (error) {
      console.error('Error simulating product inserts:', error);
      return res.status(500).json({ error: 'Internal Server Error' });
    }
  }
}

module.exports = new ProductController();
