/**
 * Mugabe Enock Portfolio + E-Commerce
 * Main JavaScript File
 */

// ========================================
// DOM Elements
// ========================================
const navbar = document.getElementById('navbar');
const navMenu = document.getElementById('navMenu');
const mobileToggle = document.getElementById('mobileToggle');
const themeToggle = document.getElementById('themeToggle');
const cartIcon = document.getElementById('cartIcon');
const cartCount = document.getElementById('cartCount');
const authBtn = document.getElementById('authBtn');
const toast = document.getElementById('toast');
const productsGrid = document.getElementById('productsGrid');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const contactForm = document.getElementById('contactForm');

// ========================================
// State Management
// ========================================
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let currentUser = JSON.parse(localStorage.getItem('user')) || null;
let currentCategory = 'all';

// ========================================
// Initialization
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initNavigation();
    initCart();
    initAuth();
    loadProducts();
    initScrollAnimations();
    initTypingEffect();
    initSkillBars();
    initLogoutButton();
});

// ========================================
// Logout Button
// ========================================
function initLogoutButton() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (window.auth) {
                window.auth.logout();
            } else {
                localStorage.removeItem('auth_token');
                localStorage.removeItem('user_data');
                localStorage.removeItem('token_expiry');
                window.location.href = 'login.html';
            }
        });
    }
}

// ========================================
// Theme Management
// ========================================
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
    });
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
    if (mobileToggle) {
        mobileToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            const icon = mobileToggle.querySelector('i');
            icon.classList.toggle('fa-bars');
            icon.classList.toggle('fa-times');
        });
    }

    // Navbar scroll effect
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.style.background = 'rgba(15, 23, 42, 0.95)';
        } else {
            navbar.style.background = 'rgba(15, 23, 42, 0.8)';
        }
    });

    // Active nav link on scroll
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-link');

    window.addEventListener('scroll', () => {
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            const sectionHeight = section.clientHeight;
            if (scrollY >= sectionTop - 200) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${current}`) {
                link.classList.add('active');
            }
        });
    });

    // Close mobile menu on link click
    navLinks.forEach(link => {
        link.addEventListener('click', () => {
            navMenu.classList.remove('active');
            const icon = mobileToggle.querySelector('i');
            icon.classList.remove('fa-times');
            icon.classList.add('fa-bars');
        });
    });
}

// ========================================
// Cart Management
// ========================================
function initCart() {
    updateCartCount();
}

function updateCartCount() {
    if (cartCount) {
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        cartCount.textContent = totalItems;
        cartCount.style.display = totalItems > 0 ? 'flex' : 'none';
    }
}

function addToCart(product) {
    const existingItem = cart.find(item => item.id === product.id);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    showToast(`${product.name} added to cart!`);
    
    // Animate cart icon
    const cartIcon = document.querySelector('.cart-icon');
    if (cartIcon) {
        cartIcon.classList.add('bounce');
        setTimeout(() => cartIcon.classList.remove('bounce'), 500);
    }
}

function buyNow(product) {
    // Clear cart and add only this product
    cart = [{ ...product, quantity: 1 }];
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    
    // Redirect to dashboard cart/checkout
    window.location.href = 'dashboard.html#cart';
}

// ========================================
// Authentication
// ========================================
function initAuth() {
    const token = localStorage.getItem('auth_token');
    const user = JSON.parse(localStorage.getItem('user_data') || 'null');
    const authBtn = document.getElementById('authBtn');
    const navMenu = document.getElementById('navMenu');
    
    if (user && authBtn) {
        // User is logged in
        if (user.role === 'admin') {
            // Admin sees Dashboard button and can access everything
            authBtn.textContent = 'Dashboard';
            authBtn.href = 'dashboard.html';
            
            // Add Admin link to nav menu
            if (navMenu && !document.getElementById('adminNavLink')) {
                const adminLink = document.createElement('li');
                adminLink.innerHTML = '<a href="dashboard.html" class="nav-link" id="adminNavLink"><i class="fas fa-cog"></i> Admin</a>';
                navMenu.appendChild(adminLink);
            }
        } else {
            // Regular user sees My Account button
            authBtn.textContent = 'My Account';
            authBtn.href = 'dashboard.html';
        }
        
        // Add logout option to nav
        const navActions = document.querySelector('.nav-actions');
        if (navActions && !document.getElementById('logoutBtn')) {
            const logoutBtn = document.createElement('a');
            logoutBtn.id = 'logoutBtn';
            logoutBtn.href = '#';
            logoutBtn.className = 'btn btn-secondary nav-btn';
            logoutBtn.innerHTML = '<i class="fas fa-sign-out-alt"></i> Logout';
            navActions.insertBefore(logoutBtn, authBtn.nextSibling);
            initLogoutButton();
        }
    } else {
        // User is not logged in
        if (authBtn) {
            authBtn.textContent = 'Login';
            authBtn.href = 'login.html';
        }
    }
}

// ========================================
// Products
// ========================================
const sampleProducts = [
    {
        id: 1,
        name: 'Luxury Sports Car',
        description: 'Premium sports car with excellent performance and sleek design. Perfect for car enthusiasts.',
        price: 85000,
        originalPrice: 95000,
        category: '1',
        categoryName: 'Cars',
        image: 'assets/images/car1.jfif',
        badge: 'Hot'
    },
    {
        id: 2,
        name: 'Classic Muscle Car',
        description: 'American muscle car with powerful V8 engine and classic styling.',
        price: 65000,
        originalPrice: null,
        category: '1',
        categoryName: 'Cars',
        image: 'assets/images/car2.jfif',
        badge: null
    },
    {
        id: 3,
        name: 'Exotic Supercar',
        description: 'Italian supercar with cutting-edge technology and breathtaking speed.',
        price: 250000,
        originalPrice: 275000,
        category: '1',
        categoryName: 'Cars',
        image: 'assets/images/car3.jfif',
        badge: 'Sale'
    },
    {
        id: 4,
        name: 'Premium Sedan',
        description: 'Luxury sedan with comfortable interior and advanced safety features.',
        price: 45000,
        originalPrice: null,
        category: '1',
        categoryName: 'Cars',
        image: 'assets/images/car4.jfif',
        badge: null
    },
    {
        id: 5,
        name: 'Electric Vehicle',
        description: 'Modern electric car with zero emissions and impressive range.',
        price: 55000,
        originalPrice: 60000,
        category: '1',
        categoryName: 'Cars',
        image: 'assets/images/car5.jfif',
        badge: 'Eco'
    },
    {
        id: 6,
        name: 'Vintage Roadster',
        description: 'Beautifully restored vintage roadster for collectors.',
        price: 75000,
        originalPrice: null,
        category: '1',
        categoryName: 'Cars',
        image: 'assets/images/car6.jfif',
        badge: 'Rare'
    },
    {
        id: 7,
        name: 'Professional Basketball',
        description: 'Official size basketball with premium grip and durability.',
        price: 45,
        originalPrice: 60,
        category: '2',
        categoryName: 'Basketball',
        image: 'assets/images/product1.jfif',
        badge: 'Sale'
    },
    {
        id: 8,
        name: 'Basketball Jersey',
        description: 'High-quality basketball jersey with breathable fabric.',
        price: 65,
        originalPrice: null,
        category: '2',
        categoryName: 'Basketball',
        image: 'assets/images/product2.jfif',
        badge: null
    }
];

async function loadProducts() {
    if (!productsGrid) return;

    // Try to fetch from API first
    try {
        const response = await fetch('../backend/products/index.php');
        if (response.ok) {
            const data = await response.json();
            if (data.success && data.data.length > 0) {
                renderProducts(data.data);
                return;
            }
        }
    } catch (error) {
        console.log('Using sample products');
    }

    // Fallback to sample products
    renderProducts(sampleProducts);
}

function renderProducts(products) {
    if (!productsGrid) return;

    const filteredProducts = currentCategory === 'all' 
        ? products 
        : products.filter(p => p.category === currentCategory);

    if (filteredProducts.length === 0) {
        productsGrid.innerHTML = `
            <div class="loading-spinner" style="grid-column: 1 / -1;">
                <p>No products found in this category.</p>
            </div>
        `;
        return;
    }

    productsGrid.innerHTML = filteredProducts.map(product => `
        <div class="product-card" data-category="${product.category}">
            <div class="product-image">
                <img src="${product.image}" alt="${product.name}" onerror="this.src='assets/images/car1.jfif'">
                ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ''}
            </div>
            <div class="product-content">
                <span class="product-category">${product.categoryName}</span>
                <h3 class="product-title">${product.name}</h3>
                <p class="product-description">${product.description}</p>
                <div class="product-footer">
                    <span class="product-price">
                        $${product.price.toLocaleString()}
                        ${product.originalPrice ? `<span class="original">$${product.originalPrice.toLocaleString()}</span>` : ''}
                    </span>
                    <div class="product-actions">
                        <button class="btn-add-cart" onclick='addToCart(${JSON.stringify(product).replace(/'/g, "&#39;")})' title="Add to Cart">
                            <i class="fas fa-cart-plus"></i>
                        </button>
                        <button class="btn-buy-now" onclick='buyNow(${JSON.stringify(product).replace(/'/g, "&#39;")})' title="Buy Now">
                            <i class="fas fa-bolt"></i> Buy
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// Category filtering
const categoryBtns = document.querySelectorAll('.category-btn');
categoryBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        categoryBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentCategory = btn.dataset.category;
        loadProducts();
    });
});

// Search functionality
if (searchBtn) {
    searchBtn.addEventListener('click', () => {
        const query = searchInput.value.toLowerCase();
        const filtered = sampleProducts.filter(p => 
            p.name.toLowerCase().includes(query) || 
            p.description.toLowerCase().includes(query)
        );
        renderProducts(filtered);
    });
}

if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            searchBtn.click();
        }
    });
}

// ========================================
// Contact Form
// ========================================
if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData(contactForm);
        const data = Object.fromEntries(formData);
        
        // Simulate form submission
        showToast('Message sent successfully!');
        contactForm.reset();
    });
}

// ========================================
// Toast Notifications
// ========================================
function showToast(message, type = 'success') {
    if (!toast) return;
    
    const toastMessage = toast.querySelector('.toast-message');
    const toastIcon = toast.querySelector('i');
    
    toastMessage.textContent = message;
    toast.className = `toast ${type}`;
    
    if (type === 'error') {
        toastIcon.className = 'fas fa-exclamation-circle';
    } else {
        toastIcon.className = 'fas fa-check-circle';
    }
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ========================================
// Scroll Animations
// ========================================
function initScrollAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in-up');
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    // Observe elements
    const animateElements = document.querySelectorAll(
        '.skill-card, .project-card, .product-card, .contact-card, .stat-item'
    );
    
    animateElements.forEach(el => {
        el.style.opacity = '0';
        observer.observe(el);
    });
}

// ========================================
// Typing Effect
// ========================================
function initTypingEffect() {
    const typingElement = document.querySelector('.typing-text');
    if (!typingElement) return;

    const texts = ['Full Stack Web Developer', 'Professional Trader', 'E-Commerce Expert', 'Car Dealer'];
    let textIndex = 0;
    let charIndex = 0;
    let isDeleting = false;

    function type() {
        const currentText = texts[textIndex];
        
        if (isDeleting) {
            typingElement.textContent = currentText.substring(0, charIndex - 1);
            charIndex--;
        } else {
            typingElement.textContent = currentText.substring(0, charIndex + 1);
            charIndex++;
        }

        let typeSpeed = isDeleting ? 50 : 100;

        if (!isDeleting && charIndex === currentText.length) {
            typeSpeed = 2000;
            isDeleting = true;
        } else if (isDeleting && charIndex === 0) {
            isDeleting = false;
            textIndex = (textIndex + 1) % texts.length;
            typeSpeed = 500;
        }

        setTimeout(type, typeSpeed);
    }

    type();
}

// ========================================
// Skill Bars Animation
// ========================================
function initSkillBars() {
    const skillBars = document.querySelectorAll('.skill-progress');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const width = entry.target.dataset.width;
                entry.target.style.width = width;
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });

    skillBars.forEach(bar => {
        bar.style.width = '0';
        observer.observe(bar);
    });
}

// ========================================
// Utility Functions
// ========================================
function formatPrice(price) {
    return '$' + price.toLocaleString();
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Export functions for global access
window.addToCart = addToCart;
window.showToast = showToast;
