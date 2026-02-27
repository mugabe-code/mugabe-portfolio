<?php
/**
 * Login API Endpoint
 * POST /backend/auth/login.php
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

// Only accept POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, null, 'Method not allowed', 405);
}

// Get JSON input
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    // Try to get from POST data
    $input = $_POST;
}

// Validate input
$email = isset($input['email']) ? sanitize($input['email']) : '';
$password = isset($input['password']) ? $input['password'] : '';

if (empty($email) || empty($password)) {
    sendResponse(false, null, 'Email and password are required', 400);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendResponse(false, null, 'Invalid email format', 400);
}

try {
    $db = new Database();
    $conn = $db->getConnection();
    
    // Find user by email
    $stmt = $conn->prepare("SELECT id, full_name, email, password, role, phone, address, avatar, created_at FROM users WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();
    
    if (!$user) {
        sendResponse(false, null, 'Invalid email or password', 401);
    }
    
    // Verify password
    if (!password_verify($password, $user['password'])) {
        sendResponse(false, null, 'Invalid email or password', 401);
    }
    
    // Generate JWT token
    $token = JWTAuth::generateToken($user['id'], $user['email'], $user['role']);
    
    // Remove password from response
    unset($user['password']);
    
    // Log activity
    logActivity($conn, $user['id'], 'LOGIN', 'User logged in successfully');
    
    sendResponse(true, [
        'user' => $user,
        'token' => $token,
        'expires_in' => JWT_EXPIRE
    ], 'Login successful');
    
} catch (PDOException $e) {
    error_log("Login error: " . $e->getMessage());
    sendResponse(false, null, 'An error occurred during login', 500);
}
?>
