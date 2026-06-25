const express = require('express');
const cors = require('cors');
const path = require('path');
const productRoutes = require('./routes/product.routes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Serve static UI assets from 'public'
app.use(express.static(path.join(__dirname, '../public')));

// API Routes
app.use('/products', productRoutes);

// Category Listing Endpoint
app.get('/categories', (req, res) => {
  const categories = ['Electronics', 'Clothing', 'Books', 'Home', 'Sports', 'Beauty'];
  return res.status(200).json(categories);
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled app error:', err);
  res.status(500).json({ error: 'Internal Server Error' });
});

module.exports = app;
