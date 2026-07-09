// Global application state
let currentUser = null;
let currentCart = [];
let selectedCategory = 'All';
let searchQuery = '';

// DOM Elements
const viewShop = document.getElementById('view-shop');
const viewAuth = document.getElementById('view-auth');
const viewOrders = document.getElementById('view-orders');
const viewCheckout = document.getElementById('view-checkout');

const navShop = document.getElementById('link-shop');
const navOrders = document.getElementById('link-orders');
const navAuth = document.getElementById('link-auth');
const navLogo = document.getElementById('btn-logo');
const authLabel = document.getElementById('auth-label');

const btnCartToggle = document.getElementById('btn-cart-toggle');
const btnCartClose = document.getElementById('btn-cart-close');
const cartDrawer = document.getElementById('cart-drawer');
const cartDrawerOverlay = document.getElementById('cart-drawer-overlay');
const cartItemsList = document.getElementById('cart-items-list');
const cartSubtotal = document.getElementById('cart-subtotal');
const cartBadgeCount = document.getElementById('cart-badge-count');
const btnCheckoutTrigger = document.getElementById('btn-checkout-trigger');

const productGrid = document.getElementById('products-grid');
const searchInput = document.getElementById('input-search');
const filterChips = document.querySelectorAll('.filter-chip');

const productModal = document.getElementById('product-modal');
const productModalBody = document.getElementById('product-modal-body');
const btnModalClose = document.getElementById('btn-modal-close');

const formLogin = document.getElementById('form-login');
const formRegister = document.getElementById('form-register');
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const panelProfile = document.getElementById('panel-profile');
const profileUsername = document.getElementById('profile-username');
const profileEmail = document.getElementById('profile-email');
const btnLogout = document.getElementById('btn-logout');

const formCheckout = document.getElementById('form-checkout');
const checkoutSummaryItems = document.getElementById('checkout-summary-items');
const checkoutSummaryTotal = document.getElementById('checkout-summary-total');

const ordersList = document.getElementById('orders-list');
const toastContainer = document.getElementById('toast-container');

// --- Helper: Toast Notification ---
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let icon = 'fa-circle-check';
  if (type === 'error') icon = 'fa-circle-exclamation';
  if (type === 'info') icon = 'fa-circle-info';
  
  toast.innerHTML = `
    <i class="fa-solid ${icon}"></i>
    <span>${message}</span>
  `;
  toastContainer.appendChild(toast);
  
  // Remove after animation completes
  setTimeout(() => {
    toast.remove();
  }, 3000);
}

// --- View Router ---
function switchView(viewName) {
  // Hide all sections, remove active class from all links
  const sections = [viewShop, viewAuth, viewOrders, viewCheckout];
  sections.forEach(s => s.classList.remove('active'));
  
  const navLinks = [navShop, navOrders, navAuth];
  navLinks.forEach(l => l.classList.remove('active'));

  closeCart();

  switch(viewName) {
    case 'shop':
      viewShop.classList.add('active');
      navShop.classList.add('active');
      loadProducts();
      break;
    case 'auth':
      viewAuth.classList.add('active');
      navAuth.classList.add('active');
      updateAuthUI();
      break;
    case 'orders':
      if (!currentUser) {
        showToast('Please sign in to view your orders.', 'error');
        switchView('auth');
      } else {
        viewOrders.classList.add('active');
        navOrders.classList.add('active');
        loadOrders();
      }
      break;
    case 'checkout':
      if (!currentUser) {
        showToast('Please sign in to checkout.', 'error');
        switchView('auth');
      } else {
        viewCheckout.classList.add('active');
        loadCheckoutSummary();
      }
      break;
  }
}

// Attach Nav Clicks
navShop.addEventListener('click', (e) => { e.preventDefault(); switchView('shop'); });
navOrders.addEventListener('click', (e) => { e.preventDefault(); switchView('orders'); });
navAuth.addEventListener('click', (e) => { e.preventDefault(); switchView('auth'); });
navLogo.addEventListener('click', (e) => { e.preventDefault(); switchView('shop'); });

// --- Auth Handling ---
tabLogin.addEventListener('click', () => {
  tabLogin.classList.add('active');
  tabRegister.classList.remove('active');
  formLogin.classList.add('active');
  formRegister.classList.remove('active');
});

tabRegister.addEventListener('click', () => {
  tabRegister.classList.add('active');
  tabLogin.classList.remove('active');
  formRegister.classList.add('active');
  formLogin.classList.remove('active');
});

async function checkUserSession() {
  try {
    const res = await fetch('/api/auth/me');
    if (res.ok) {
      const data = await res.json();
      currentUser = data.user;
    } else {
      currentUser = null;
    }
  } catch (err) {
    console.error('Session verification failed:', err);
    currentUser = null;
  }
  updateAuthUI();
}

function updateAuthUI() {
  if (currentUser) {
    authLabel.textContent = `Profile (${currentUser.username})`;
    formLogin.style.display = 'none';
    formRegister.style.display = 'none';
    tabLogin.style.display = 'none';
    tabRegister.style.display = 'none';
    document.querySelector('.auth-card').style.display = 'none';
    
    panelProfile.style.display = 'block';
    profileUsername.textContent = currentUser.username;
    profileEmail.textContent = currentUser.email;
  } else {
    authLabel.textContent = 'Sign In';
    formLogin.style.display = 'block';
    formRegister.style.display = 'none';
    tabLogin.style.display = 'block';
    tabRegister.style.display = 'block';
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    document.querySelector('.auth-card').style.display = 'block';
    
    panelProfile.style.display = 'none';
  }
}

formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (res.ok) {
      currentUser = data.user;
      showToast('Logged in successfully!');
      updateAuthUI();
      switchView('shop');
      fetchCart();
    } else {
      showToast(data.error || 'Authentication failed', 'error');
    }
  } catch (err) {
    showToast('Network error during login', 'error');
  }
});

formRegister.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('register-username').value;
  const email = document.getElementById('register-email').value;
  const password = document.getElementById('register-password').value;

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password })
    });
    const data = await res.json();
    if (res.ok) {
      currentUser = data.user;
      showToast('Account registered successfully!');
      updateAuthUI();
      switchView('shop');
      fetchCart();
    } else {
      showToast(data.error || 'Registration failed', 'error');
    }
  } catch (err) {
    showToast('Network error during registration', 'error');
  }
});

btnLogout.addEventListener('click', async () => {
  try {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    if (res.ok) {
      currentUser = null;
      currentCart = [];
      updateCartBadge();
      showToast('Signed out successfully.');
      updateAuthUI();
      switchView('shop');
    }
  } catch (err) {
    showToast('Could not sign out.', 'error');
  }
});

// --- Catalog/Products Handling ---
async function loadProducts() {
  productGrid.innerHTML = `
    <div class="loading-spinner">
      <i class="fa-solid fa-spinner fa-spin"></i> Fetching curated collection...
    </div>
  `;

  try {
    let url = `/api/products?category=${encodeURIComponent(selectedCategory)}`;
    if (searchQuery) {
      url += `&search=${encodeURIComponent(searchQuery)}`;
    }

    const res = await fetch(url);
    const products = await res.json();
    
    if (products.length === 0) {
      productGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1/-1;">
          <i class="fa-solid fa-face-frown"></i>
          <h3>No products match your criteria</h3>
          <p>Try clearing filters or looking for something else.</p>
        </div>
      `;
      return;
    }

    productGrid.innerHTML = products.map(product => `
      <article class="product-card">
        <div class="product-img-wrapper" onclick="openProductModal('${product.id}')">
          <img src="${product.image}" alt="${product.name}" class="product-img">
          <span class="product-badge">${product.category}</span>
        </div>
        <div class="product-info">
          <h3 class="product-title" onclick="openProductModal('${product.id}')" style="cursor:pointer;">${product.name}</h3>
          <div class="product-rating">
            <i class="fa-solid fa-star"></i> ${product.rating} <span>(${product.stock} left)</span>
          </div>
          <p class="product-desc">${product.description}</p>
          <div class="product-footer">
            <span class="product-price">$${product.price.toFixed(2)}</span>
            <button class="btn-icon" onclick="addToCart('${product.id}')" ${product.stock <= 0 ? 'disabled' : ''}>
              <i class="fa-solid ${product.stock <= 0 ? 'fa-ban' : 'fa-plus'}"></i>
            </button>
          </div>
        </div>
      </article>
    `).join('');

  } catch (err) {
    productGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1/-1;">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <h3>Error loading catalog</h3>
        <p>Please refresh the page and check your connection.</p>
      </div>
    `;
  }
}

// Search and Filter Listeners
searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value.trim();
  loadProducts();
});

filterChips.forEach(chip => {
  chip.addEventListener('click', () => {
    filterChips.forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    selectedCategory = chip.dataset.category;
    loadProducts();
  });
});

// --- Modal Detail Panel ---
async function openProductModal(productId) {
  try {
    const res = await fetch(`/api/products/${productId}`);
    const product = await res.json();
    
    productModalBody.innerHTML = `
      <div class="modal-detail-wrapper">
        <div class="modal-img-panel">
          <img src="${product.image}" alt="${product.name}">
        </div>
        <div class="modal-info-panel">
          <span class="modal-category">${product.category}</span>
          <h2 class="modal-title">${product.name}</h2>
          <div class="modal-rating">
            <i class="fa-solid fa-star"></i> ${product.rating} / 5.0
          </div>
          <p class="modal-desc">${product.description}</p>
          <span class="modal-stock ${product.stock > 0 ? 'instock' : 'outofstock'}">
            <i class="fa-solid ${product.stock > 0 ? 'fa-check-circle' : 'fa-times-circle'}"></i> 
            ${product.stock > 0 ? `In Stock (${product.stock} remaining)` : 'Out of Stock'}
          </span>
          <div class="modal-footer">
            <span class="modal-price">$${product.price.toFixed(2)}</span>
            <button class="btn-primary" onclick="addToCart('${product.id}'); closeModal();" ${product.stock <= 0 ? 'disabled' : ''} style="width:auto;">
              <i class="fa-solid fa-cart-shopping"></i> Add to Shopping Cart
            </button>
          </div>
        </div>
      </div>
    `;
    
    productModal.classList.add('active');
  } catch (err) {
    showToast('Failed to load item description', 'error');
  }
}

function closeModal() {
  productModal.classList.remove('active');
}

btnModalClose.addEventListener('click', closeModal);
productModal.addEventListener('click', (e) => {
  if (e.target === productModal) closeModal();
});

// --- Cart Panel Drawers ---
function toggleCart() {
  cartDrawer.classList.toggle('active');
  cartDrawerOverlay.classList.toggle('active');
}

function closeCart() {
  cartDrawer.classList.remove('active');
  cartDrawerOverlay.classList.remove('active');
}

btnCartToggle.addEventListener('click', toggleCart);
btnCartClose.addEventListener('click', closeCart);
cartDrawerOverlay.addEventListener('click', closeCart);

async function fetchCart() {
  try {
    const res = await fetch('/api/cart');
    currentCart = await res.json();
    updateCartUI();
  } catch (err) {
    console.error('Failed to get cart:', err);
  }
}

function updateCartBadge() {
  const totalItems = currentCart.reduce((sum, item) => sum + item.quantity, 0);
  cartBadgeCount.textContent = totalItems;
}

function updateCartUI() {
  updateCartBadge();
  
  if (currentCart.length === 0) {
    cartItemsList.innerHTML = `
      <div style="text-align:center; padding: 3rem 1rem; color: var(--text-secondary);">
        <i class="fa-solid fa-cart-flatbed-suitcase" style="font-size:2.5rem; margin-bottom:1rem; opacity:0.5;"></i>
        <p>Your shopping cart is currently empty</p>
      </div>
    `;
    cartSubtotal.textContent = '$0.00';
    btnCheckoutTrigger.disabled = true;
    return;
  }

  btnCheckoutTrigger.disabled = false;
  let total = 0;
  
  cartItemsList.innerHTML = currentCart.map(item => {
    const itemTotal = item.product.price * item.quantity;
    total += itemTotal;
    return `
      <div class="cart-item">
        <img src="${item.product.image}" alt="${item.product.name}" class="cart-item-img">
        <div class="cart-item-info">
          <div class="cart-item-title">${item.product.name}</div>
          <div class="cart-item-price">$${item.product.price.toFixed(2)}</div>
          <div class="cart-item-actions">
            <button class="qty-btn" onclick="updateCartQty('${item.productId}', ${item.quantity - 1})">-</button>
            <span class="qty-val">${item.quantity}</span>
            <button class="qty-btn" onclick="updateCartQty('${item.productId}', ${item.quantity + 1})">+</button>
          </div>
        </div>
        <button class="btn-remove-item" onclick="removeCartItem('${item.productId}')">
          <i class="fa-regular fa-trash-can"></i>
        </button>
      </div>
    `;
  }).join('');

  cartSubtotal.textContent = `$${total.toFixed(2)}`;
}

async function addToCart(productId) {
  try {
    const res = await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, quantity: 1 })
    });
    if (res.ok) {
      showToast('Added to cart!');
      fetchCart();
    } else {
      const data = await res.json();
      showToast(data.error || 'Could not add item to cart', 'error');
    }
  } catch (err) {
    showToast('Connection error', 'error');
  }
}

async function updateCartQty(productId, newQty) {
  try {
    const res = await fetch(`/api/cart/${productId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: newQty })
    });
    if (res.ok) {
      fetchCart();
    }
  } catch (err) {
    showToast('Failed to adjust item quantity', 'error');
  }
}

async function removeCartItem(productId) {
  try {
    const res = await fetch(`/api/cart/${productId}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      showToast('Item removed from cart.');
      fetchCart();
    }
  } catch (err) {
    showToast('Failed to remove item', 'error');
  }
}

btnCheckoutTrigger.addEventListener('click', () => {
  if (!currentUser) {
    showToast('Please sign in to proceed to checkout', 'info');
    switchView('auth');
  } else {
    switchView('checkout');
  }
});

// --- Checkout Handling ---
function loadCheckoutSummary() {
  let total = 0;
  checkoutSummaryItems.innerHTML = currentCart.map(item => {
    const lineTotal = item.product.price * item.quantity;
    total += lineTotal;
    return `
      <div class="checkout-summary-item">
        <span>${item.product.name} <strong class="order-item-qty">x ${item.quantity}</strong></span>
        <span>$${lineTotal.toFixed(2)}</span>
      </div>
    `;
  }).join('');

  checkoutSummaryTotal.textContent = `$${total.toFixed(2)}`;
}

formCheckout.addEventListener('submit', async (e) => {
  e.preventDefault();
  const address = document.getElementById('checkout-address').value;

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address })
    });
    const data = await res.json();
    
    if (res.ok) {
      showToast('Order completed successfully! Receipt generated.', 'success');
      formCheckout.reset();
      currentCart = [];
      updateCartUI();
      switchView('orders');
    } else {
      showToast(data.error || 'Failed to process checkout order', 'error');
    }
  } catch (err) {
    showToast('Network error during order checkout', 'error');
  }
});

// --- Orders History ---
async function loadOrders() {
  ordersList.innerHTML = `
    <div class="loading-spinner">
      <i class="fa-solid fa-spinner fa-spin"></i> Retrieving order history...
    </div>
  `;

  try {
    const res = await fetch('/api/orders');
    const orders = await res.json();

    if (orders.length === 0) {
      ordersList.innerHTML = `
        <div class="empty-state">
          <i class="fa-solid fa-receipt"></i>
          <h3>No orders found</h3>
          <p>You haven't placed any orders yet. Go back to shop and grab some items!</p>
          <button class="btn-primary" onclick="switchView('shop')">Explore Shop</button>
        </div>
      `;
      return;
    }

    ordersList.innerHTML = orders.map(order => {
      const dateStr = new Date(order.createdAt).toLocaleString();
      return `
        <div class="order-card">
          <div class="order-card-header">
            <div class="order-meta-info">
              <h3>Order ID: #${order.id.split('_')[1]}</h3>
              <span>Date: ${dateStr}</span>
            </div>
            <div class="order-status">${order.status}</div>
          </div>
          <div class="order-card-items">
            ${order.items.map(item => `
              <div class="order-item-row">
                <span>${item.name} <strong class="order-item-qty">x ${item.quantity}</strong></span>
                <span>$${(item.price * item.quantity).toFixed(2)}</span>
              </div>
            `).join('')}
          </div>
          <div class="order-card-footer">
            <div class="order-address-box">
              <i class="fa-solid fa-truck"></i> Ship to: ${order.shippingAddress}
            </div>
            <div class="order-grand-total">Total: $${order.total.toFixed(2)}</div>
          </div>
        </div>
      `;
    }).join('');

  } catch (err) {
    ordersList.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-circle-exclamation"></i>
        <h3>Failed to load orders</h3>
        <p>Please refresh the page and try again.</p>
      </div>
    `;
  }
}

// Globals expose for onclick handlers in generated HTML strings
window.addToCart = addToCart;
window.openProductModal = openProductModal;
window.closeModal = closeModal;
window.updateCartQty = updateCartQty;
window.removeCartItem = removeCartItem;
window.switchView = switchView;

// Initial Startup Calls
checkUserSession();
fetchCart();
loadProducts();
