import express from 'express';
import session from 'express-session';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session configuration
app.use(session({
  secret: 'codealpha-ecommerce-secret-key-2026',
  resave: false,
  saveUninitialized: true,
  cookie: {
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    httpOnly: true,
    secure: false // Set to true if using HTTPS
  }
}));

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Secure Password Hashing Helpers using native crypto
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedValue) {
  if (!storedValue || !storedValue.includes(':')) return false;
  const [salt, storedHash] = storedValue.split(':');
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return hash === storedHash;
}

// Authentication Middleware
function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: 'Unauthorized. Please login.' });
  }
  next();
}

// --- API Endpoints ---

// Register
app.post('/api/auth/register', (req, res) => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Please provide username, email, and password.' });
  }

  const users = db.getUsers();
  if (users.find(u => u.username.toLowerCase() === username.toLowerCase())) {
    return res.status(400).json({ error: 'Username is already taken.' });
  }
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(400).json({ error: 'Email is already registered.' });
  }

  const newUser = {
    id: 'user_' + Date.now(),
    username,
    email,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  db.saveUsers(users);

  // Auto-login
  req.session.user = {
    id: newUser.id,
    username: newUser.username,
    email: newUser.email
  };
  req.session.cart = [];

  res.status(201).json({ message: 'User registered successfully', user: req.session.user });
});

// Login
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Please provide username and password.' });
  }

  const users = db.getUsers();
  const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  req.session.user = {
    id: user.id,
    username: user.username,
    email: user.email
  };

  if (!req.session.cart) {
    req.session.cart = [];
  }

  res.json({ message: 'Logged in successfully', user: req.session.user });
});

// Logout
app.post('/api/auth/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Could not log out. Try again.' });
    }
    res.json({ message: 'Logged out successfully' });
  });
});

// Get current user session
app.get('/api/auth/me', (req, res) => {
  if (req.session.user) {
    res.json({ user: req.session.user });
  } else {
    res.status(401).json({ error: 'Not authenticated' });
  }
});

// Get products list with filtering/searching
app.get('/api/products', (req, res) => {
  const products = db.getProducts();
  const { category, search } = req.query;
  
  let filtered = [...products];

  if (category && category !== 'All') {
    filtered = filtered.filter(p => p.category.toLowerCase() === category.toLowerCase());
  }

  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(p => 
      p.name.toLowerCase().includes(q) || 
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }

  res.json(filtered);
});

// Get single product details
app.get('/api/products/:id', (req, res) => {
  const products = db.getProducts();
  const product = products.find(p => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json(product);
});

// Cart - Get cart details
app.get('/api/cart', (req, res) => {
  if (!req.session.cart) {
    req.session.cart = [];
  }
  
  // Resolve item details
  const products = db.getProducts();
  const cartWithDetails = req.session.cart.map(item => {
    const prod = products.find(p => p.id === item.productId);
    return {
      ...item,
      product: prod || { name: 'Unknown Product', price: 0, image: '', category: '' }
    };
  }).filter(item => item.product.price > 0); // Filter out deleted products

  res.json(cartWithDetails);
});

// Cart - Add item to cart
app.post('/api/cart', (req, res) => {
  const { productId, quantity } = req.body;
  const qty = parseInt(quantity, 10) || 1;
  
  if (!productId) {
    return res.status(400).json({ error: 'Product ID required' });
  }

  const products = db.getProducts();
  const product = products.find(p => p.id === productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  if (!req.session.cart) {
    req.session.cart = [];
  }

  const existingItemIndex = req.session.cart.findIndex(item => item.productId === productId);
  if (existingItemIndex > -1) {
    req.session.cart[existingItemIndex].quantity += qty;
  } else {
    req.session.cart.push({ productId, quantity: qty });
  }

  res.json({ message: 'Product added to cart', cart: req.session.cart });
});

// Cart - Update quantity
app.put('/api/cart/:productId', (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;
  const qty = parseInt(quantity, 10);

  if (qty <= 0) {
    // Delete item if qty is 0 or less
    req.session.cart = (req.session.cart || []).filter(item => item.productId !== productId);
    return res.json({ message: 'Item removed from cart', cart: req.session.cart });
  }

  if (!req.session.cart) {
    req.session.cart = [];
  }

  const item = req.session.cart.find(i => i.productId === productId);
  if (!item) {
    return res.status(404).json({ error: 'Item not in cart' });
  }

  item.quantity = qty;
  res.json({ message: 'Cart updated', cart: req.session.cart });
});

// Cart - Remove item
app.delete('/api/cart/:productId', (req, res) => {
  const { productId } = req.params;
  req.session.cart = (req.session.cart || []).filter(item => item.productId !== productId);
  res.json({ message: 'Item removed from cart', cart: req.session.cart });
});

// Order Processing - Checkout
app.post('/api/orders', requireAuth, (req, res) => {
  const cart = req.session.cart || [];
  if (cart.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  const products = db.getProducts();
  const orders = db.getOrders();
  
  // Verify stock and calculate total
  let total = 0;
  const orderItems = [];

  for (const item of cart) {
    const prodIndex = products.findIndex(p => p.id === item.productId);
    if (prodIndex === -1) {
      return res.status(400).json({ error: `Product not found.` });
    }
    const product = products[prodIndex];
    if (product.stock < item.quantity) {
      return res.status(400).json({ error: `Not enough stock for ${product.name}. Only ${product.stock} left.` });
    }
    
    // Decrement stock
    products[prodIndex].stock -= item.quantity;
    total += product.price * item.quantity;
    orderItems.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity: item.quantity
    });
  }

  const newOrder = {
    id: 'order_' + Date.now(),
    userId: req.session.user.id,
    items: orderItems,
    total: parseFloat(total.toFixed(2)),
    status: 'Processed',
    createdAt: new Date().toISOString(),
    shippingAddress: req.body.address || 'Standard Delivery Address'
  };

  orders.push(newOrder);
  
  // Save order and updated products stock
  db.saveOrders(orders);
  db.saveProducts(products);

  // Clear session cart
  req.session.cart = [];

  res.status(201).json({ message: 'Order placed successfully!', order: newOrder });
});

// Orders List (for active user)
app.get('/api/orders', requireAuth, (req, res) => {
  const orders = db.getOrders();
  const userOrders = orders.filter(o => o.userId === req.session.user.id);
  // Sort by newest first
  userOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(userOrders);
});

// SPA routing fallback: Serve index.html for all page requests (optional, but since we use hashes or tabs, static root serves index.html)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`E-commerce server listening on http://localhost:${PORT}`);
});
