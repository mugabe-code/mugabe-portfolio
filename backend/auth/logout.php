<?php
/**
 * Logout API Endpoint
 * POST /backend/auth/logout.php
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

// Only accept POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, null, 'Method not allowed', 405);
}

try {
    $user = auth();
    
    $db = new Database();
    $conn = $db->getConnection();
    
    // Log activity
    logActivity($conn, $user['sub'], 'LOGOUT', 'User logged out');
    
    sendResponse(true, null, 'Logout successful');
    
} catch (Exception $e) {
    sendResponse(false, null, 'An error occurred during logout', 500);
}
?>
