<?php
/**
 * Register API Endpoint
 * POST /backend/auth/register.php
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
    $input = $_POST;
}

// Validate input
$fullName = isset($input['full_name']) ? sanitize($input['full_name']) : '';
$email = isset($input['email']) ? sanitize($input['email']) : '';
$password = isset($input['password']) ? $input['password'] : '';
$phone = isset($input['phone']) ? sanitize($input['phone']) : '';
$address = isset($input['address']) ? sanitize($input['address']) : '';

// Required fields validation
if (empty($fullName) || empty($email) || empty($password)) {
    sendResponse(false, null, 'Full name, email, and password are required', 400);
}

// Email validation
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendResponse(false, null, 'Invalid email format', 400);
}

// Password validation
if (strlen($password) < 6) {
    sendResponse(false, null, 'Password must be at least 6 characters long', 400);
}

// Name validation
if (strlen($fullName) < 2) {
    sendResponse(false, null, 'Full name must be at least 2 characters long', 400);
}

try {
    $db = new Database();
    $conn = $db->getConnection();
    
    // Check if email already exists
    $stmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
    $stmt->execute([$email]);
    
    if ($stmt->fetch()) {
        sendResponse(false, null, 'Email already registered', 409);
    }
    
    // Hash password
    $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
    
    // Insert new user
    $stmt = $conn->prepare("INSERT INTO users (full_name, email, password, role, phone, address) VALUES (?, ?, ?, 'user', ?, ?)");
    $stmt->execute([$fullName, $email, $hashedPassword, $phone, $address]);
    
    $userId = $conn->lastInsertId();
    
    // Get the created user
    $stmt = $conn->prepare("SELECT id, full_name, email, role, phone, address, avatar, created_at FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    
    // Generate JWT token
    $token = JWTAuth::generateToken($user['id'], $user['email'], $user['role']);
    
    // Log activity
    logActivity($conn, $user['id'], 'REGISTER', 'New user registered');
    
    sendResponse(true, [
        'user' => $user,
        'token' => $token,
        'expires_in' => JWT_EXPIRE
    ], 'Registration successful', 201);
    
} catch (PDOException $e) {
    error_log("Registration error: " . $e->getMessage());
    sendResponse(false, null, 'An error occurred during registration', 500);
}
?>
