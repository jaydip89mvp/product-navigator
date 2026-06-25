const express = require('express');
const productController = require('../controllers/product.controller');

const router = express.Router();

// Get paginated list of products
router.get('/', productController.getProducts.bind(productController));

// Simulate inserting 50 new products
router.post('/simulate-insert', productController.simulateInsert.bind(productController));

module.exports = router;
