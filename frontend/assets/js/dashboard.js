/**
 * Dashboard JavaScript
 * Mugabe Enock Portfolio + E-Commerce
 */

// ========================================
// Configuration
// ========================================
const API_BASE_URL = '../backend';
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_data';

// ========================================
// State
// ========================================
let currentUser = null;
let isAdmin = false;

// ========================================
// DOM Elements
// ========================================
const sidebar = document.getElementById('sidebar');
const sidebarClose = document.getElementById('sidebarClose');
const menuToggle = document.getElementById('menuToggle');
const themeToggle = document.getElementById('themeToggle');
const logoutBtn = document.getElementById('logoutBtn');
const navLinks = document.querySelectorAll('.nav-link');
const pages = document.querySelectorAll('.page');

// ========================================
// Initialization
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    initAuth();
    initTheme();
    initNavigation();
    initLogout();
    loadDashboardData();
});

// ========================================
// Authentication Check
// ========================================
function initAuth() {
    const token = localStorage.getItem(TOKEN_KEY);
    const userData = localStorage.getItem(USER_KEY);
    
    if (!token || !userData) {
        window.location.href = 'login.html';
        return;
    }
    
    currentUser = JSON.parse(userData);
    isAdmin = currentUser.role === 'admin';
    
    // Update UI with user info
    document.getElementById('userName').textContent = currentUser.full_name;
    document.getElementById('userRole').textContent = isAdmin ? 'Administrator' : 'Customer';
    
    // Setup admin-only features
    setupAdminFeatures();
    
    // Update sidebar based on role
    updateSidebarForRole();
    
    // Redirect non-admin users trying to access admin pages
    const currentPage = window.location.hash.replace('#', '') || 'overview';
    const adminPages = ['users', 'products', 'orders-admin', 'analytics'];
    
    if (!isAdmin && adminPages.includes(currentPage)) {
        showToast('Access denied. Admin privileges required.', 'error');
        window.location.hash = 'overview';
        return;
    }
}

// ========================================
// Admin Features Setup
// ========================================
function setupAdminFeatures() {
    if (isAdmin) {
        // Show admin section in sidebar
        const adminSection = document.getElementById('adminSection');
        if (adminSection) {
            adminSection.style.display = 'block';
        }
        
        // Load admin pages content
        loadAdminPages();
    }
}

// ========================================
// Update Sidebar Based on Role
// ========================================
function updateSidebarForRole() {
    const cartLink = document.querySelector('[data-page="cart"]');
    const ordersLink = document.querySelector('[data-page="orders"]');
    
    if (isAdmin) {
        // Hide customer-only links for admin
        if (cartLink) cartLink.style.display = 'none';
    } else {
        // Regular user - hide admin links
        const adminSection = document.getElementById('adminSection');
        if (adminSection) adminSection.style.display = 'none';
    }
}

// ========================================
// Load Admin Pages
// ========================================
function loadAdminPages() {
    const pageContent = document.querySelector('.page-content');
    
    // Users Management Page
    const usersPage = document.createElement('div');
    usersPage.className = 'page';
    usersPage.id = 'users';
    usersPage.innerHTML = `
        <div class="page-header">
            <h1 class="page-title">User Management</h1>
            <div class="page-actions">
                <div class="search-box">
                    <i class="fas fa-search"></i>
                    <input type="text" id="userSearch" placeholder="Search users...">
                </div>
                <button class="btn btn-primary" id="addUserBtn">
                    <i class="fas fa-plus"></i> Add User
                </button>
            </div>
        </div>
        <div class="data-card">
            <div class="table-responsive">
                <table class="data-table" id="usersTable">
                    <thead>
                        <tr>
                            <th>User</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Phone</th>
                            <th>Joined</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="usersTableBody">
                        <tr><td colspan="6" class="text-center">Loading users...</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;
    pageContent.appendChild(usersPage);
    
    // Products Management Page
    const productsPage = document.createElement('div');
    productsPage.className = 'page';
    productsPage.id = 'products';
    productsPage.innerHTML = `
        <div class="page-header">
            <h1 class="page-title">Product Management</h1>
            <div class="page-actions">
                <div class="search-box">
                    <i class="fas fa-search"></i>
                    <input type="text" id="productSearch" placeholder="Search products...">
                </div>
                <button class="btn btn-primary" id="addProductBtn">
                    <i class="fas fa-plus"></i> Add Product
                </button>
            </div>
        </div>
        <div class="data-card">
            <div class="table-responsive">
                <table class="data-table" id="productsTable">
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Category</th>
                            <th>Price</th>
                            <th>Stock</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="productsTableBody">
                        <tr><td colspan="6" class="text-center">Loading products...</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;
    pageContent.appendChild(productsPage);
    
    // Orders Admin Page
    const ordersAdminPage = document.createElement('div');
    ordersAdminPage.className = 'page';
    ordersAdminPage.id = 'orders-admin';
    ordersAdminPage.innerHTML = `
        <div class="page-header">
            <h1 class="page-title">All Orders</h1>
            <div class="page-actions">
                <div class="search-box">
                    <i class="fas fa-search"></i>
                    <input type="text" id="orderSearch" placeholder="Search orders...">
                </div>
                <select id="orderStatusFilter" style="padding: 0.625rem; background: var(--bg-primary); border: 1px solid rgba(255,255,255,0.1); border-radius: var(--radius-lg); color: var(--text-primary);">
                    <option value="">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                </select>
            </div>
        </div>
        <div class="data-card">
            <div class="table-responsive">
                <table class="data-table" id="ordersTable">
                    <thead>
                        <tr>
                            <th>Order #</th>
                            <th>Customer</th>
                            <th>Total</th>
                            <th>Status</th>
                            <th>Payment</th>
                            <th>Date</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="ordersTableBody">
                        <tr><td colspan="7" class="text-center">Loading orders...</td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;
    pageContent.appendChild(ordersAdminPage);
    
    // Analytics Page
    const analyticsPage = document.createElement('div');
    analyticsPage.className = 'page';
    analyticsPage.id = 'analytics';
    analyticsPage.innerHTML = `
        <div class="page-header">
            <h1 class="page-title">Analytics Dashboard</h1>
        </div>
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-icon bg-primary">
                    <i class="fas fa-users"></i>
                </div>
                <div class="stat-info">
                    <h3 id="totalUsers">0</h3>
                    <p>Total Users</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon bg-success">
                    <i class="fas fa-shopping-bag"></i>
                </div>
                <div class="stat-info">
                    <h3 id="totalSales">0</h3>
                    <p>Total Sales</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon bg-info">
                    <i class="fas fa-dollar-sign"></i>
                </div>
                <div class="stat-info">
                    <h3 id="totalRevenue">$0</h3>
                    <p>Total Revenue</p>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-icon bg-warning">
                    <i class="fas fa-box"></i>
                </div>
                <div class="stat-info">
                    <h3 id="totalProducts">0</h3>
                    <p>Products</p>
                </div>
            </div>
        </div>
        <div class="dashboard-section">
            <h2>Recent Activity</h2>
            <div id="activityLog">
                <p class="text-center">Loading activity...</p>
            </div>
        </div>
    `;
    pageContent.appendChild(analyticsPage);
}

// ========================================
// Theme Management
// ========================================
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
    
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
            updateThemeIcon(newTheme);
        });
    }
}

function updateThemeIcon(theme) {
    if (themeToggle) {
        themeToggle.innerHTML = theme === 'dark' 
            ? '<i class="fas fa-moon"></i>' 
            : '<i class="fas fa-sun"></i>';
    }
}

// ========================================
// Navigation
// ========================================
function initNavigation() {
    // Mobile menu toggle
    if (menuToggle) {
        menuToggle.addEventListener('click', () => {
            sidebar.classList.add('active');
        });
    }
    
    if (sidebarClose) {
        sidebarClose.addEventListener('click', () => {
            sidebar.classList.remove('active');
        });
    }
    
    // Page navigation
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetPage = link.dataset.page;
            
            // Update active states
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            
            // Show target page
            pages.forEach(page => {
                page.classList.remove('active');
                if (page.id === targetPage) {
                    page.classList.add('active');
                }
            });
            
            // Close mobile sidebar
            sidebar.classList.remove('active');
            
            // Load page data
            loadPageData(targetPage);
        });
    });
}

// ========================================
// Load Page Data
// ========================================
function loadPageData(page) {
    switch(page) {
        case 'users':
            if (isAdmin) loadUsers();
            break;
        case 'products':
            if (isAdmin) loadProducts();
            break;
        case 'orders-admin':
            if (isAdmin) loadOrders();
            break;
        case 'analytics':
            if (isAdmin) loadAnalytics();
            break;
        case 'orders':
            loadUserOrders();
            break;
        case 'cart':
            loadCart();
            break;
        case 'profile':
            loadProfile();
            break;
    }
}

// ========================================
// Load Dashboard Data
// ========================================
function loadDashboardData() {
    // Load stats
    loadStats();
    
    // Load recent orders
    loadRecentOrders();
}

function loadStats() {
    // Mock data - replace with API calls
    document.getElementById('totalOrders').textContent = '12';
    document.getElementById('completedOrders').textContent = '8';
    document.getElementById('pendingOrders').textContent = '3';
    document.getElementById('totalSpent').textContent = '$2,450';
}

function loadRecentOrders() {
    const tbody = document.getElementById('recentOrdersTable');
    tbody.innerHTML = `
        <tr>
            <td>#ORD-001</td>
            <td>2024-02-15</td>
            <td>$450</td>
            <td><span class="status-badge status-completed">Completed</span></td>
            <td><button class="btn btn-sm btn-primary">View</button></td>
        </tr>
        <tr>
            <td>#ORD-002</td>
            <td>2024-02-14</td>
            <td>$1,200</td>
            <td><span class="status-badge status-processing">Processing</span></td>
            <td><button class="btn btn-sm btn-primary">View</button></td>
        </tr>
    `;
}

// ========================================
// Admin: Load Users
// ========================================
async function loadUsers() {
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '<tr><td colspan="6" class="text-center">Loading users...</td></tr>';
    
    try {
        const response = await fetch(`${API_BASE_URL}/admin/users.php`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem(TOKEN_KEY)}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            renderUsers(data.data.users || data.data);
        } else {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center">Failed to load users</td></tr>';
        }
    } catch (error) {
        console.error('Error loading users:', error);
        // Show mock data for demo
        renderUsers([
            { id: 1, full_name: 'Mugabe Enock', email: 'mugabeenock032@gmail.com', role: 'admin', phone: '+256700000000', created_at: '2024-02-19' },
            { id: 2, full_name: 'John Doe', email: 'john@example.com', role: 'user', phone: '+256700000001', created_at: '2024-02-18' }
        ]);
    }
    
    // Setup add user button
    const addUserBtn = document.getElementById('addUserBtn');
    if (addUserBtn) {
        addUserBtn.onclick = () => openUserModal();
    }
}

function renderUsers(users) {
    const tbody = document.getElementById('usersTableBody');
    
    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No users found</td></tr>';
        return;
    }
    
    tbody.innerHTML = users.map(user => `
        <tr>
            <td>
                <div class="user-cell">
                    <div class="user-avatar-sm">${user.full_name.charAt(0)}</div>
                    <span>${user.full_name}</span>
                </div>
            </td>
            <td>${user.email}</td>
            <td><span class="role-badge role-${user.role}">${user.role}</span></td>
            <td>${user.phone || '-'}</td>
            <td>${new Date(user.created_at).toLocaleDateString()}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editUser(${user.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteUser(${user.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// ========================================
// Admin: Load Products
// ========================================
async function loadProducts() {
    const tbody = document.getElementById('productsTableBody');
    tbody.innerHTML = '<tr><td colspan="6" class="text-center">Loading products...</td></tr>';
    
    // Mock data for demo
    setTimeout(() => {
        renderProducts([
            { id: 1, name: 'Luxury Sports Car', category: 'Cars', price: 85000, stock: 3, status: 'active' },
            { id: 2, name: 'Professional Basketball', category: 'Basketball', price: 45, stock: 50, status: 'active' }
        ]);
    }, 500);
}

function renderProducts(products) {
    const tbody = document.getElementById('productsTableBody');
    
    tbody.innerHTML = products.map(product => `
        <tr>
            <td>${product.name}</td>
            <td>${product.category}</td>
            <td>$${product.price.toLocaleString()}</td>
            <td>${product.stock}</td>
            <td><span class="status-badge status-${product.status}">${product.status}</span></td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editProduct(${product.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteProduct(${product.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

// ========================================
// Admin: Load Analytics
// ========================================
function loadAnalytics() {
    document.getElementById('totalUsers').textContent = '25';
    document.getElementById('totalSales').textContent = '156';
    document.getElementById('totalRevenue').textContent = '$45,230';
    document.getElementById('totalProducts').textContent = '18';
}

// ========================================
// User Functions
// ========================================
async function loadUserOrders() {
    const tbody = document.getElementById('allOrdersTable');
    if (!tbody) return;
    
    tbody.innerHTML = '<tr><td colspan="6" class="text-center">Loading your orders...</td></tr>';
    
    try {
        const response = await fetch(`${API_BASE_URL}/orders/index.php`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem(TOKEN_KEY)}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            renderUserOrders(data.data.orders || []);
        } else {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center">Failed to load orders</td></tr>';
        }
    } catch (error) {
        console.error('Error loading orders:', error);
        // Show mock data
        renderUserOrders([
            { id: 1, order_number: 'ORD-001', total_price: 450, status: 'completed', payment_status: 'paid', created_at: '2024-02-19', items: [{ product_name: 'Luxury Sports Car', quantity: 1 }] }
        ]);
    }
}

function renderUserOrders(orders) {
    const tbody = document.getElementById('allOrdersTable');
    if (!tbody) return;
    
    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">You have no orders yet. <a href="index.html#shop">Start shopping!</a></td></tr>';
        return;
    }
    
    tbody.innerHTML = orders.map(order => `
        <tr>
            <td>${order.order_number}</td>
            <td>${new Date(order.created_at).toLocaleDateString()}</td>
            <td>${order.items ? order.items.length : 0} item(s)</td>
            <td>$${parseFloat(order.total_price).toLocaleString()}</td>
            <td><span class="status-badge status-${order.status}">${order.status}</span></td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="viewOrderDetails(${order.id})">
                    <i class="fas fa-eye"></i> View
                </button>
            </td>
        </tr>
    `).join('');
}

function viewOrderDetails(orderId) {
    showToast(`Viewing order ${orderId} - Full details coming soon!`, 'info');
}

function loadCart() {
    const cartItems = document.getElementById('cartItems');
    const cartSubtotal = document.getElementById('cartSubtotal');
    const cartTotal = document.getElementById('cartTotal');
    const checkoutBtn = document.getElementById('checkoutBtn');
    
    // Get cart from localStorage
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="empty-cart"><i class="fas fa-shopping-cart"></i><br>Your cart is empty</p>';
        if (cartSubtotal) cartSubtotal.textContent = '$0';
        if (cartTotal) cartTotal.textContent = '$0';
        if (checkoutBtn) checkoutBtn.disabled = true;
        return;
    }
    
    // Calculate totals
    let subtotal = 0;
    cartItems.innerHTML = cart.map((item, index) => {
        subtotal += item.price * item.quantity;
        return `
            <div class="cart-item" data-index="${index}">
                <img src="${item.image}" alt="${item.name}" onerror="this.src='assets/images/car1.jfif'">
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <p class="cart-item-price">$${item.price.toLocaleString()}</p>
                </div>
                <div class="cart-item-quantity">
                    <button onclick="updateCartQuantity(${index}, -1)">-</button>
                    <span>${item.quantity}</span>
                    <button onclick="updateCartQuantity(${index}, 1)">+</button>
                </div>
                <button class="cart-item-remove" onclick="removeFromCart(${index})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
    }).join('');
    
    if (cartSubtotal) cartSubtotal.textContent = '$' + subtotal.toLocaleString();
    if (cartTotal) cartTotal.textContent = '$' + subtotal.toLocaleString();
    if (checkoutBtn) {
        checkoutBtn.disabled = false;
        checkoutBtn.onclick = openCheckoutModal;
    }
}

function updateCartQuantity(index, change) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (cart[index]) {
        cart[index].quantity += change;
        if (cart[index].quantity <= 0) {
            cart.splice(index, 1);
        }
        localStorage.setItem('cart', JSON.stringify(cart));
        loadCart();
        updateCartCount();
    }
}

function removeFromCart(index) {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    cart.splice(index, 1);
    localStorage.setItem('cart', JSON.stringify(cart));
    loadCart();
    updateCartCount();
    showToast('Item removed from cart', 'success');
}

function openCheckoutModal() {
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (cart.length === 0) {
        showToast('Your cart is empty', 'error');
        return;
    }
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'checkoutModal';
    modal.innerHTML = `
        <div class="modal-overlay" onclick="closeCheckoutModal()"></div>
        <div class="modal-content" style="max-width: 600px;">
            <div class="modal-header">
                <h3><i class="fas fa-credit-card"></i> Checkout</h3>
                <button class="modal-close" onclick="closeCheckoutModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <form id="checkoutForm" onsubmit="placeOrder(event)">
                <div class="modal-body">
                    <div class="order-summary">
                        <h4>Order Summary</h4>
                        <div class="order-items">
                            ${cart.map(item => `
                                <div class="order-item">
                                    <span>${item.name} x ${item.quantity}</span>
                                    <span>$${(item.price * item.quantity).toLocaleString()}</span>
                                </div>
                            `).join('')}
                        </div>
                        <div class="order-total">
                            <strong>Total: $${total.toLocaleString()}</strong>
                        </div>
                    </div>
                    <div class="form-group">
                        <label>Shipping Address *</label>
                        <textarea name="shipping_address" rows="3" required placeholder="Enter your full shipping address"></textarea>
                    </div>
                    <div class="form-group">
                        <label>Phone Number *</label>
                        <input type="tel" name="phone" required placeholder="Enter your phone number">
                    </div>
                    <div class="form-group">
                        <label>Order Notes (Optional)</label>
                        <textarea name="notes" rows="2" placeholder="Any special instructions..."></textarea>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="closeCheckoutModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-check"></i> Place Order
                    </button>
                </div>
            </form>
        </div>
    `;
    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add('active'), 10);
}

function closeCheckoutModal() {
    const modal = document.getElementById('checkoutModal');
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => modal.remove(), 300);
    }
}

async function placeOrder(event) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);
    
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    if (cart.length === 0) {
        showToast('Your cart is empty', 'error');
        return;
    }
    
    const orderData = {
        items: cart.map(item => ({
            product_id: item.id,
            quantity: item.quantity
        })),
        shipping_address: formData.get('shipping_address'),
        phone: formData.get('phone'),
        notes: formData.get('notes')
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/orders/create.php`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem(TOKEN_KEY)}`
            },
            body: JSON.stringify(orderData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            // Clear cart
            localStorage.removeItem('cart');
            updateCartCount();
            
            closeCheckoutModal();
            showToast(`Order placed successfully! Order #${result.data.order_number}`, 'success');
            
            // Redirect to orders page
            setTimeout(() => {
                window.location.hash = 'orders';
                loadUserOrders();
            }, 1500);
        } else {
            showToast(result.message || 'Failed to place order', 'error');
        }
    } catch (error) {
        console.error('Order error:', error);
        showToast('Network error. Please try again.', 'error');
    }
}

function loadProfile() {
    if (currentUser) {
        document.getElementById('profileName').value = currentUser.full_name;
        document.getElementById('profileEmail').value = currentUser.email;
        document.getElementById('profilePhone').value = currentUser.phone || '';
        document.getElementById('profileAddress').value = currentUser.address || '';
    }
}

// ========================================
// Logout
// ========================================
function initLogout() {
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(USER_KEY);
            window.location.href = 'login.html';
        });
    }
}

// ========================================
// Admin Actions
// ========================================
function editUser(id) {
    showToast(`Edit user ${id}`, 'info');
}

function deleteUser(id) {
    if (confirm('Are you sure you want to delete this user?')) {
        showToast(`User ${id} deleted`, 'success');
    }
}

function editProduct(id) {
    showToast(`Edit product ${id}`, 'info');
}

function deleteProduct(id) {
    if (confirm('Are you sure you want to delete this product?')) {
        showToast(`Product ${id} deleted`, 'success');
    }
}

// ========================================
// Toast Notification
// ========================================
function showToast(message, type = 'success', duration = 3000) {
    const existingToast = document.querySelector('.toast');
    if (existingToast) existingToast.remove();
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
        <span class="toast-message">${message}</span>
    `;
    
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

// ========================================
// User Modal & CRUD
// ========================================
function openUserModal(user = null) {
    const isEdit = user !== null;
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'userModal';
    modal.innerHTML = `
        <div class="modal-overlay" onclick="closeUserModal()"></div>
        <div class="modal-content">
            <div class="modal-header">
                <h3>${isEdit ? 'Edit User' : 'Add New User'}</h3>
                <button class="modal-close" onclick="closeUserModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <form id="userForm" onsubmit="saveUser(event, ${user ? user.id : 'null'})">
                <div class="modal-body">
                    <div class="form-group">
                        <label>Full Name *</label>
                        <input type="text" name="full_name" value="${user ? user.full_name : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Email *</label>
                        <input type="email" name="email" value="${user ? user.email : ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Phone</label>
                        <input type="tel" name="phone" value="${user ? user.phone || '' : ''}">
                    </div>
                    <div class="form-group">
                        <label>Address</label>
                        <input type="text" name="address" value="${user ? user.address || '' : ''}">
                    </div>
                    <div class="form-group">
                        <label>Role</label>
                        <select name="role">
                            <option value="user" ${user && user.role === 'user' ? 'selected' : ''}>User</option>
                            <option value="admin" ${user && user.role === 'admin' ? 'selected' : ''}>Admin</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>${isEdit ? 'New Password (leave blank to keep current)' : 'Password *'}</label>
                        <input type="password" name="password" ${isEdit ? '' : 'required'} minlength="6">
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="closeUserModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> ${isEdit ? 'Update' : 'Create'} User
                    </button>
                </div>
            </form>
        </div>
    `;
    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add('active'), 10);
}

function closeUserModal() {
    const modal = document.getElementById('userModal');
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => modal.remove(), 300);
    }
}

async function saveUser(event, userId) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);
    const data = Object.fromEntries(formData);
    
    const isEdit = userId !== null;
    const url = `${API_BASE_URL}/admin/users.php`;
    const method = isEdit ? 'PUT' : 'POST';
    
    if (isEdit) {
        data.user_id = userId;
    }
    
    // Remove empty password on edit
    if (isEdit && !data.password) {
        delete data.password;
    }
    
    // Show loading state
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem(TOKEN_KEY)}`
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            const userName = data.full_name;
            const userRole = data.role === 'admin' ? 'Administrator' : 'Customer';
            
            if (isEdit) {
                showToast(`User "${userName}" updated successfully!`, 'success', 5000);
            } else {
                showToast(`✅ SUCCESS! User "${userName}" has been added as ${userRole}. They can now login with their email and password.`, 'success', 6000);
            }
            
            closeUserModal();
            loadUsers();
        } else {
            showToast(result.message || 'Failed to save user', 'error');
        }
    } catch (error) {
        console.error('Error saving user:', error);
        showToast('Network error. Please try again.', 'error');
    } finally {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

async function editUser(id) {
    // Find user in table
    const rows = document.querySelectorAll('#usersTableBody tr');
    let user = null;
    rows.forEach(row => {
        if (row.dataset.userId == id) {
            user = {
                id: id,
                full_name: row.cells[0].textContent.trim(),
                email: row.cells[1].textContent.trim(),
                role: row.cells[2].textContent.trim().toLowerCase(),
                phone: row.cells[3].textContent.trim()
            };
        }
    });
    
    // If not found in table, fetch from API
    if (!user) {
        try {
            const response = await fetch(`${API_BASE_URL}/admin/users.php?id=${id}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem(TOKEN_KEY)}`
                }
            });
            const data = await response.json();
            if (data.success) {
                user = data.data;
            }
        } catch (error) {
            console.error('Error fetching user:', error);
        }
    }
    
    if (user) {
        openUserModal(user);
    } else {
        showToast('User not found', 'error');
    }
}

async function deleteUser(id) {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/admin/users.php?id=${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem(TOKEN_KEY)}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            showToast('User deleted successfully', 'success');
            loadUsers();
        } else {
            showToast(result.message || 'Failed to delete user', 'error');
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        showToast('Network error. Please try again.', 'error');
    }
}

// ========================================
// Order Modal & CRUD
// ========================================
async function loadOrders() {
    const tbody = document.getElementById('ordersTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '<tr><td colspan="7" class="text-center">Loading orders...</td></tr>';
    
    try {
        const response = await fetch(`${API_BASE_URL}/admin/orders.php`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem(TOKEN_KEY)}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            renderOrders(data.data.orders || data.data);
        } else {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center">Failed to load orders</td></tr>';
        }
    } catch (error) {
        console.error('Error loading orders:', error);
        // Mock data
        renderOrders([
            { id: 1, order_number: 'ORD-001', user_name: 'John Doe', total_price: 450, status: 'completed', payment_status: 'paid', created_at: '2024-02-19' },
            { id: 2, order_number: 'ORD-002', user_name: 'Jane Smith', total_price: 1200, status: 'pending', payment_status: 'pending', created_at: '2024-02-18' }
        ]);
    }
}

function renderOrders(orders) {
    const tbody = document.getElementById('ordersTableBody');
    if (!tbody) return;
    
    if (orders.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">No orders found</td></tr>';
        return;
    }
    
    tbody.innerHTML = orders.map(order => `
        <tr data-order-id="${order.id}">
            <td>${order.order_number}</td>
            <td>${order.user_name || 'Unknown'}</td>
            <td>$${parseFloat(order.total_price).toLocaleString()}</td>
            <td><span class="status-badge status-${order.status}">${order.status}</span></td>
            <td><span class="status-badge status-${order.payment_status}">${order.payment_status}</span></td>
            <td>${new Date(order.created_at).toLocaleDateString()}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="editOrder(${order.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-info" onclick="viewOrder(${order.id})">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteOrder(${order.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function editOrder(id) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'orderModal';
    modal.innerHTML = `
        <div class="modal-overlay" onclick="closeOrderModal()"></div>
        <div class="modal-content">
            <div class="modal-header">
                <h3>Update Order Status</h3>
                <button class="modal-close" onclick="closeOrderModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <form id="orderForm" onsubmit="updateOrderStatus(event, ${id})">
                <div class="modal-body">
                    <div class="form-group">
                        <label>Order Status</label>
                        <select name="status">
                            <option value="pending">Pending</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Payment Status</label>
                        <select name="payment_status">
                            <option value="pending">Pending</option>
                            <option value="paid">Paid</option>
                            <option value="failed">Failed</option>
                        </select>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="closeOrderModal()">Cancel</button>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Update Order
                    </button>
                </div>
            </form>
        </div>
    `;
    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add('active'), 10);
}

function closeOrderModal() {
    const modal = document.getElementById('orderModal');
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => modal.remove(), 300);
    }
}

async function updateOrderStatus(event, orderId) {
    event.preventDefault();
    const form = event.target;
    const formData = new FormData(form);
    const data = {
        order_id: orderId,
        status: formData.get('status'),
        payment_status: formData.get('payment_status')
    };
    
    try {
        const response = await fetch(`${API_BASE_URL}/admin/orders.php`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem(TOKEN_KEY)}`
            },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showToast('Order updated successfully', 'success');
            closeOrderModal();
            loadOrders();
        } else {
            showToast(result.message || 'Failed to update order', 'error');
        }
    } catch (error) {
        console.error('Error updating order:', error);
        showToast('Network error. Please try again.', 'error');
    }
}

function viewOrder(id) {
    showToast(`View order ${id} - Feature coming soon`, 'info');
}

async function deleteOrder(id) {
    if (!confirm('Are you sure you want to delete this order? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/admin/orders.php?id=${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem(TOKEN_KEY)}`
            }
        });
        
        const result = await response.json();
        
        if (result.success) {
            showToast('Order deleted successfully', 'success');
            loadOrders();
        } else {
            showToast(result.message || 'Failed to delete order', 'error');
        }
    } catch (error) {
        console.error('Error deleting order:', error);
        showToast('Network error. Please try again.', 'error');
    }
}

function editProduct(id) {
    showToast(`Edit product ${id} - Feature coming soon`, 'info');
}

function deleteProduct(id) {
    if (confirm('Are you sure you want to delete this product?')) {
        showToast(`Product ${id} deleted`, 'success');
    }
}

// ========================================
// Export functions
// ========================================
window.openUserModal = openUserModal;
window.closeUserModal = closeUserModal;
window.saveUser = saveUser;
window.editUser = editUser;
window.deleteUser = deleteUser;
window.editOrder = editOrder;
window.closeOrderModal = closeOrderModal;
window.updateOrderStatus = updateOrderStatus;
window.viewOrder = viewOrder;
window.deleteOrder = deleteOrder;
window.editProduct = editProduct;
window.deleteProduct = deleteProduct;
