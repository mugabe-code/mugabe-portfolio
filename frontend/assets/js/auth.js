/**
 * Authentication JavaScript
 * Mugabe Enock Portfolio + E-Commerce
 */

// ========================================
// Configuration
// ========================================
const API_BASE_URL = '../backend';
const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_data';

// ========================================
// DOM Elements
// ========================================
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const togglePasswordBtns = document.querySelectorAll('.toggle-password');

// ========================================
// Initialization
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initPasswordToggle();
    initForms();
    checkAuthStatus();
});

// ========================================
// Theme Management
// ========================================
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
}

// ========================================
// Password Toggle
// ========================================
function initPasswordToggle() {
    togglePasswordBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const input = btn.parentElement.querySelector('input');
            const icon = btn.querySelector('i');
            
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.remove('fa-eye');
                icon.classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                icon.classList.remove('fa-eye-slash');
                icon.classList.add('fa-eye');
            }
        });
    });
}

// ========================================
// Form Initialization
// ========================================
function initForms() {
    if (loginForm) {
        initLoginForm();
    }
    
    if (registerForm) {
        initRegisterForm();
    }
}

// ========================================
// Login Form
// ========================================
function initLoginForm() {
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const loginBtn = document.getElementById('loginBtn');
    const loginTypeOptions = document.querySelectorAll('.login-type-option');
    
    // Handle login type selection
    loginTypeOptions.forEach(option => {
        option.addEventListener('click', () => {
            loginTypeOptions.forEach(opt => opt.classList.remove('active'));
            option.classList.add('active');
            option.querySelector('input').checked = true;
        });
    });
    
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Clear previous errors
        clearErrors();
        
        // Get selected login type
        const loginType = document.querySelector('input[name="login_type"]:checked').value;
        
        // Validate inputs
        let isValid = true;
        
        if (!validateEmail(emailInput.value)) {
            showFieldError(emailInput, 'Please enter a valid email address');
            isValid = false;
        }
        
        if (passwordInput.value.length < 1) {
            showFieldError(passwordInput, 'Password is required');
            isValid = false;
        }
        
        if (!isValid) return;
        
        // Show loading state
        setLoading(loginBtn, true);
        
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    email: emailInput.value.trim(),
                    password: passwordInput.value
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                const user = data.data.user;
                
                // Check if user role matches selected login type
                if (loginType === 'admin' && user.role !== 'admin') {
                    showToast('Access denied. This account does not have admin privileges.', 'error');
                    setLoading(loginBtn, false);
                    return;
                }
                
                // Store auth data
                localStorage.setItem(TOKEN_KEY, data.data.token);
                localStorage.setItem(USER_KEY, JSON.stringify(user));
                localStorage.setItem('token_expiry', Date.now() + (data.data.expires_in * 1000));
                
                showToast(data.message || 'Login successful!', 'success');
                
                // Redirect based on role and login type
                setTimeout(() => {
                    if (user.role === 'admin') {
                        // Admin can access both dashboard and website
                        if (loginType === 'admin') {
                            window.location.href = 'dashboard.html';
                        } else {
                            window.location.href = 'index.html';
                        }
                    } else {
                        // Regular user only goes to website
                        window.location.href = 'index.html';
                    }
                }, 1500);
            } else {
                showToast(data.message || 'Login failed', 'error');
                
                // Add shake animation to form
                loginForm.classList.add('shake');
                setTimeout(() => loginForm.classList.remove('shake'), 500);
            }
        } catch (error) {
            console.error('Login error:', error);
            showToast('Network error. Please try again.', 'error');
        } finally {
            setLoading(loginBtn, false);
        }
    });
}

// ========================================
// Register Form
// ========================================
function initRegisterForm() {
    const fullNameInput = document.getElementById('fullName');
    const emailInput = document.getElementById('email');
    const phoneInput = document.getElementById('phone');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const registerBtn = document.getElementById('registerBtn');
    
    // Password strength indicator
    if (passwordInput) {
        passwordInput.addEventListener('input', () => {
            checkPasswordStrength(passwordInput.value);
        });
    }
    
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Clear previous errors
        clearErrors();
        
        // Validate inputs
        let isValid = true;
        
        if (fullNameInput.value.trim().length < 2) {
            showFieldError(fullNameInput, 'Full name must be at least 2 characters');
            isValid = false;
        }
        
        if (!validateEmail(emailInput.value)) {
            showFieldError(emailInput, 'Please enter a valid email address');
            isValid = false;
        }
        
        if (passwordInput.value.length < 6) {
            showFieldError(passwordInput, 'Password must be at least 6 characters');
            isValid = false;
        }
        
        if (passwordInput.value !== confirmPasswordInput.value) {
            showFieldError(confirmPasswordInput, 'Passwords do not match');
            isValid = false;
        }
        
        const agreeCheckbox = registerForm.querySelector('input[name="agree"]');
        if (agreeCheckbox && !agreeCheckbox.checked) {
            showToast('Please agree to the Terms and Privacy Policy', 'error');
            isValid = false;
        }
        
        if (!isValid) return;
        
        // Show loading state
        setLoading(registerBtn, true);
        
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    full_name: fullNameInput.value.trim(),
                    email: emailInput.value.trim(),
                    phone: phoneInput.value.trim(),
                    password: passwordInput.value
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Store auth data
                localStorage.setItem(TOKEN_KEY, data.data.token);
                localStorage.setItem(USER_KEY, JSON.stringify(data.data.user));
                localStorage.setItem('token_expiry', Date.now() + (data.data.expires_in * 1000));
                
                showToast(data.message || 'Registration successful!', 'success');
                
                // Redirect to home
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1500);
            } else {
                showToast(data.message || 'Registration failed', 'error');
            }
        } catch (error) {
            console.error('Registration error:', error);
            showToast('Network error. Please try again.', 'error');
        } finally {
            setLoading(registerBtn, false);
        }
    });
}

// ========================================
// Password Strength Checker
// ========================================
function checkPasswordStrength(password) {
    let strength = 0;
    const strengthBar = document.querySelector('.strength-progress');
    const strengthText = document.querySelector('.strength-text');
    
    if (!strengthBar) return;
    
    if (password.length >= 6) strength++;
    if (password.length >= 10) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^a-zA-Z0-9]/.test(password)) strength++;
    
    strengthBar.className = 'strength-progress';
    
    if (password.length === 0) {
        strengthBar.style.width = '0';
        if (strengthText) strengthText.textContent = '';
    } else if (strength <= 2) {
        strengthBar.classList.add('weak');
        if (strengthText) strengthText.textContent = 'Weak password';
    } else if (strength <= 4) {
        strengthBar.classList.add('medium');
        if (strengthText) strengthText.textContent = 'Medium strength';
    } else {
        strengthBar.classList.add('strong');
        if (strengthText) strengthText.textContent = 'Strong password';
    }
}

// ========================================
// Validation Helpers
// ========================================
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function showFieldError(input, message) {
    input.classList.add('error');
    
    // Remove existing error message
    const existingError = input.parentElement.parentElement.querySelector('.field-error');
    if (existingError) {
        existingError.remove();
    }
    
    // Add error message
    const errorDiv = document.createElement('div');
    errorDiv.className = 'field-error';
    errorDiv.textContent = message;
    input.parentElement.parentElement.appendChild(errorDiv);
    
    // Remove error on input
    input.addEventListener('input', () => {
        input.classList.remove('error');
        const error = input.parentElement.parentElement.querySelector('.field-error');
        if (error) error.remove();
    }, { once: true });
}

function clearErrors() {
    // Clear input errors
    document.querySelectorAll('input.error').forEach(input => {
        input.classList.remove('error');
    });
    
    // Clear error messages
    document.querySelectorAll('.field-error').forEach(error => {
        error.remove();
    });
}

// ========================================
// UI Helpers
// ========================================
function setLoading(button, isLoading) {
    if (isLoading) {
        button.classList.add('loading');
        button.disabled = true;
    } else {
        button.classList.remove('loading');
        button.disabled = false;
    }
}

function showToast(message, type = 'success') {
    // Remove existing toast
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }
    
    // Create toast
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        <span class="toast-message">${message}</span>
    `;
    
    document.body.appendChild(toast);
    
    // Show toast
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Hide toast after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ========================================
// Authentication Status
// ========================================
function checkAuthStatus() {
    const token = localStorage.getItem(TOKEN_KEY);
    const user = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    const expiry = localStorage.getItem('token_expiry');
    
    // Check if token is expired
    if (expiry && Date.now() > parseInt(expiry)) {
        logout();
        return;
    }
    
    // If on login/register page and already logged in, redirect
    const currentPage = window.location.pathname;
    if ((currentPage.includes('login.html') || currentPage.includes('register.html')) && token && user) {
        if (user.role === 'admin') {
            window.location.href = 'dashboard.html';
        } else {
            window.location.href = 'index.html';
        }
    }
}

// ========================================
// Logout Function
// ========================================
function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('token_expiry');
    window.location.href = 'login.html';
}

// ========================================
// API Helper with Auth
// ========================================
async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem(TOKEN_KEY);
    
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
        }
    };
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    });
    
    // Handle 401 - Token expired or invalid
    if (response.status === 401) {
        logout();
        throw new Error('Session expired. Please login again.');
    }
    
    return response.json();
}

// ========================================
// Get Current User
// ========================================
function getCurrentUser() {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
}

// ========================================
// Check if Authenticated
// ========================================
function isAuthenticated() {
    const token = localStorage.getItem(TOKEN_KEY);
    const expiry = localStorage.getItem('token_expiry');
    
    if (!token) return false;
    if (expiry && Date.now() > parseInt(expiry)) {
        logout();
        return false;
    }
    
    return true;
}

// ========================================
// Check if Admin
// ========================================
function isAdmin() {
    const user = getCurrentUser();
    return user && user.role === 'admin';
}

// ========================================
// Export functions for global use
// ========================================
window.auth = {
    logout,
    getCurrentUser,
    isAuthenticated,
    isAdmin,
    apiRequest
};
