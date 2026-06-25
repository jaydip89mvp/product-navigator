// App State
const state = {
  currentCategory: '',
  cursorUpdatedAt: null,
  cursorId: null,
  limit: 24,
  isLoading: false,
  loadedCount: 0
};

// Elements
const el = {
  categoriesContainer: document.getElementById('categories-container'),
  productsContainer: document.getElementById('products-container'),
  btnLoadMore: document.getElementById('btn-load-more'),
  loadMoreLoader: document.getElementById('load-more-loader'),
  productCount: document.getElementById('product-count')
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  fetchCategories();
  fetchProducts(true); // Initial fetch, resetting list
  setupEventListeners();
});

// Event Listeners Setup
function setupEventListeners() {
  // Load More Button
  el.btnLoadMore.addEventListener('click', () => {
    if (!state.isLoading && state.cursorUpdatedAt) {
      fetchProducts(false);
    }
  });

  // Category Filtering Event Delegation
  el.categoriesContainer.addEventListener('click', (event) => {
    const btn = event.target.closest('.category-btn');
    if (!btn) return;

    // Toggle active state
    document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Update state and re-fetch
    state.currentCategory = btn.getAttribute('data-category');
    addLog(`Changed category filter to: ${state.currentCategory || 'All'}`, 'system');
    fetchProducts(true); // Reset feed
  });
}

// Write helper to log fetch activity
function addLog(message, type = 'info') {
  const timestamp = new Date().toLocaleTimeString();
  console.log(`[${timestamp}] ${message}`);
}

// Fetch categories from backend
async function fetchCategories() {
  try {
    const response = await fetch('/categories');
    if (!response.ok) throw new Error('Failed to fetch categories');
    
    const categories = await response.json();
    
    // Add categories to UI
    categories.forEach(category => {
      const btn = document.createElement('button');
      btn.className = 'category-btn';
      btn.setAttribute('data-category', category);
      btn.innerHTML = `${category}`;
      el.categoriesContainer.appendChild(btn);
    });
  } catch (error) {
    console.error('Error loading categories:', error);
    addLog('Error fetching categories from backend', 'system');
  }
}

// Fetch products from backend
async function fetchProducts(resetFeed = false) {
  if (state.isLoading) return;
  
  state.isLoading = true;
  if (resetFeed) {
    state.cursorUpdatedAt = null;
    state.cursorId = null;
    state.loadedCount = 0;
    el.productsContainer.innerHTML = `
      <div class="loading-state">
        <span class="loader"></span>
        <p>Fetching products...</p>
      </div>
    `;
    el.btnLoadMore.disabled = true;
  } else {
    el.loadMoreLoader.classList.remove('hidden');
    el.btnLoadMore.classList.add('loading');
  }

  try {
    // Construct Query URL
    let url = `/products?limit=${state.limit}`;
    if (state.currentCategory) {
      url += `&category=${encodeURIComponent(state.currentCategory)}`;
    }
    if (state.cursorUpdatedAt && state.cursorId) {
      url += `&cursorUpdatedAt=${encodeURIComponent(state.cursorUpdatedAt)}&cursorId=${state.cursorId}`;
    }

    addLog(`GET ${url}`, 'query');
    const start = Date.now();
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch products');
    
    const data = await response.json();
    const timeTaken = Date.now() - start;
    
    const products = data.products;
    const nextCursor = data.nextCursor;

    addLog(`Fetched ${products.length} products in ${timeTaken}ms`, 'success');

    if (resetFeed) {
      el.productsContainer.innerHTML = '';
    }

    if (products.length === 0 && resetFeed) {
      el.productsContainer.innerHTML = `
        <div class="empty-state">
          <i class="fa-regular fa-folder-open"></i>
          <p>No products found in this category.</p>
        </div>
      `;
      el.btnLoadMore.disabled = true;
    } else {
      renderProducts(products);
      state.loadedCount += products.length;
      el.productCount.textContent = `${state.loadedCount} loaded`;
      
      // Update pagination cursor state
      if (nextCursor) {
        state.cursorUpdatedAt = nextCursor.updatedAt;
        state.cursorId = nextCursor.id;
        el.btnLoadMore.disabled = false;
      } else {
        state.cursorUpdatedAt = null;
        state.cursorId = null;
        el.btnLoadMore.disabled = true;
      }
    }

  } catch (error) {
    console.error('Error fetching products:', error);
    addLog(`Error fetching products: ${error.message}`, 'system');
    if (resetFeed) {
      el.productsContainer.innerHTML = `
        <div class="empty-state">
          <i class="fa-solid fa-triangle-exclamation" style="color: var(--danger);"></i>
          <p>Error connecting to database server. Check backend logs.</p>
        </div>
      `;
    }
  } finally {
    state.isLoading = false;
    el.loadMoreLoader.classList.add('hidden');
    el.btnLoadMore.classList.remove('loading');
  }
}

// Render product list to DOM
function renderProducts(products) {
  products.forEach(product => {
    const card = document.createElement('div');
    card.className = 'product-card';
    
    const catClass = product.category.toLowerCase();
    const formattedPrice = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(product.price);
    
    // Format timestamp nicely
    const updatedTime = new Date(product.updatedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'});
    
    card.innerHTML = `
      <div class="card-top">
        <span class="product-id">#${product.id}</span>
        <span class="category-tag ${catClass}">${product.category}</span>
      </div>
      <h3 class="product-name" title="${product.name}">${product.name}</h3>
      <div class="card-bottom">
        <div class="price-box">
          <span class="price-label">Price</span>
          <span class="price-value">${formattedPrice}</span>
        </div>
        <div class="date-box">
          <span class="date-label">Updated At</span>
          <span>${updatedTime}</span>
        </div>
      </div>
    `;
    
    el.productsContainer.appendChild(card);
  });
}
