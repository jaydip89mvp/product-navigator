const prisma = require('../db/prisma');

/**
 * Service to handle product database operations.
 */
class ProductService {
  /**
   * Retrieves products with cursor-based pagination and category filtering.
   * Sorting is newest updated first (updatedAt DESC, id DESC).
   * 
   * @param {Object} params
   * @param {number} params.limit - Number of products to fetch
   * @param {string} [params.category] - Optional category filter
   * @param {string} [params.cursorUpdatedAt] - ISO String of the last item's updatedAt
   * @param {number} [params.cursorId] - ID of the last item
   * @returns {Promise<{ products: Array, nextCursor: { updatedAt: string, id: number }|null }>}
   */
  async getProducts({ limit, category, cursorUpdatedAt, cursorId }) {
    const where = {};

    // Filter by category if provided
    if (category) {
      where.category = category;
    }

    // Apply cursor logic to get products older/earlier than the cursor
    if (cursorUpdatedAt && cursorId) {
      const activeProvider = prisma._activeProvider;
      const idCursor = activeProvider === 'sqlite' ? Number(cursorId) : BigInt(cursorId);

      where.OR = [
        {
          updatedAt: {
            lt: new Date(cursorUpdatedAt)
          }
        },
        {
          updatedAt: new Date(cursorUpdatedAt),
          id: {
            lt: idCursor
          }
        }
      ];
    }

    // Execute query using index-aligned orderBy
    const products = await prisma.product.findMany({
      where,
      orderBy: [
        { updatedAt: 'desc' },
        { id: 'desc' }
      ],
      take: limit
    });

    // Format products to resolve BigInt and Decimal serialization issues
    const formattedProducts = products.map(product => ({
      id: Number(product.id),
      name: product.name,
      category: product.category,
      price: Number(product.price),
      createdAt: product.createdAt,
      updatedAt: product.updatedAt
    }));

    // Determine next cursor coordinates
    let nextCursor = null;
    if (formattedProducts.length === limit) {
      const lastProduct = formattedProducts[formattedProducts.length - 1];
      nextCursor = {
        updatedAt: lastProduct.updatedAt.toISOString(),
        id: lastProduct.id
      };
    }

    return {
      products: formattedProducts,
      nextCursor
    };
  }

  /**
   * Simulate adding new products to the database for real-time testing.
   * @param {number} count - Number of products to add
   * @returns {Promise<Array>}
   */
  async createSimulatedProducts(count = 50) {
    const categories = ['Electronics', 'Clothing', 'Books', 'Home', 'Sports', 'Beauty'];
    const now = new Date();
    
    const productsData = Array.from({ length: count }).map((_, index) => {
      // Offset timestamps slightly to make them unique and newest
      const timestamp = new Date(now.getTime() + (index + 1) * 1000);
      return {
        name: `Simulated Product ${Math.floor(Math.random() * 100000)}`,
        category: categories[Math.floor(Math.random() * categories.length)],
        price: Number((Math.random() * 100 + 5).toFixed(2)),
        createdAt: timestamp,
        updatedAt: timestamp
      };
    });

    await prisma.product.createMany({
      data: productsData
    });

    // Fetch the newly inserted items to return them
    const newProducts = await prisma.product.findMany({
      orderBy: [
        { updatedAt: 'desc' },
        { id: 'desc' }
      ],
      take: count
    });

    return newProducts.map(p => ({
      id: Number(p.id),
      name: p.name,
      category: p.category,
      price: Number(p.price),
      createdAt: p.createdAt,
      updatedAt: p.updatedAt
    }));
  }
}

module.exports = new ProductService();
