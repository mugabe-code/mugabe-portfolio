<?php
/**
 * User Profile API Endpoint
 * GET/PUT /backend/auth/profile.php
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

$db = new Database();
$conn = $db->getConnection();

// Authenticate user
$user = userAuth();
$userId = $user['sub'];

// GET - Retrieve profile
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $stmt = $conn->prepare("SELECT id, full_name, email, role, phone, address, avatar, created_at FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $profile = $stmt->fetch();
        
        if (!$profile) {
            sendResponse(false, null, 'User not found', 404);
        }
        
        sendResponse(true, $profile, 'Profile retrieved successfully');
        
    } catch (PDOException $e) {
        error_log("Profile fetch error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// PUT - Update profile
if ($_SERVER['REQUEST_METHOD'] === 'PUT' || $_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        $input = $_POST;
    }
    
    $fullName = isset($input['full_name']) ? sanitize($input['full_name']) : '';
    $phone = isset($input['phone']) ? sanitize($input['phone']) : '';
    $address = isset($input['address']) ? sanitize($input['address']) : '';
    
    if (empty($fullName)) {
        sendResponse(false, null, 'Full name is required', 400);
    }
    
    try {
        $stmt = $conn->prepare("UPDATE users SET full_name = ?, phone = ?, address = ? WHERE id = ?");
        $stmt->execute([$fullName, $phone, $address, $userId]);
        
        // Get updated profile
        $stmt = $conn->prepare("SELECT id, full_name, email, role, phone, address, avatar, created_at FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $profile = $stmt->fetch();
        
        logActivity($conn, $userId, 'PROFILE_UPDATE', 'User updated their profile');
        
        sendResponse(true, $profile, 'Profile updated successfully');
        
    } catch (PDOException $e) {
        error_log("Profile update error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// Method not allowed
sendResponse(false, null, 'Method not allowed', 405);
?>
