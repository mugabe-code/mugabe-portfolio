<?php
/**
 * Admin Users Management API Endpoint
 * GET/DELETE /backend/admin/users.php
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

$db = new Database();
$conn = $db->getConnection();

// Admin only
$user = adminAuth();

// GET - List all users
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
        $limit = isset($_GET['limit']) ? min(50, max(1, intval($_GET['limit']))) : 20;
        $offset = ($page - 1) * $limit;
        $search = isset($_GET['search']) ? sanitize($_GET['search']) : '';
        
        $whereConditions = ["1=1"];
        $params = [];
        
        if ($search) {
            $whereConditions[] = "(full_name LIKE ? OR email LIKE ?)";
            $params[] = "%$search%";
            $params[] = "%$search%";
        }
        
        $whereClause = 'WHERE ' . implode(' AND ', $whereConditions);
        
        // Get total count
        $countSql = "SELECT COUNT(*) as total FROM users $whereClause";
        $stmt = $conn->prepare($countSql);
        $stmt->execute($params);
        $total = $stmt->fetch()['total'];
        
        // Get users
        $sql = "SELECT id, full_name, email, phone, address, role, created_at 
                FROM users 
                $whereClause 
                ORDER BY created_at DESC 
                LIMIT ? OFFSET ?";
        
        $params[] = $limit;
        $params[] = $offset;
        
        $stmt = $conn->prepare($sql);
        $stmt->execute($params);
        $users = $stmt->fetchAll();
        
        sendResponse(true, [
            'users' => $users,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total' => $total,
                'total_pages' => ceil($total / $limit)
            ]
        ], 'Users retrieved successfully');
        
    } catch (PDOException $e) {
        error_log("Users fetch error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// POST - Create new user
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    $fullName = isset($input['full_name']) ? sanitize($input['full_name']) : '';
    $email = isset($input['email']) ? sanitize($input['email']) : '';
    $password = isset($input['password']) ? $input['password'] : '';
    $phone = isset($input['phone']) ? sanitize($input['phone']) : '';
    $address = isset($input['address']) ? sanitize($input['address']) : '';
    $role = isset($input['role']) ? sanitize($input['role']) : 'user';
    
    // Validation
    if (empty($fullName) || empty($email) || empty($password)) {
        sendResponse(false, null, 'Full name, email, and password are required', 400);
    }
    
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        sendResponse(false, null, 'Invalid email format', 400);
    }
    
    if (strlen($password) < 6) {
        sendResponse(false, null, 'Password must be at least 6 characters', 400);
    }
    
    try {
        // Check if email exists
        $stmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->execute([$email]);
        if ($stmt->fetch()) {
            sendResponse(false, null, 'Email already registered', 409);
        }
        
        // Hash password
        $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
        
        // Insert user
        $stmt = $conn->prepare("INSERT INTO users (full_name, email, password, role, phone, address) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$fullName, $email, $hashedPassword, $role, $phone, $address]);
        
        $userId = $conn->lastInsertId();
        
        logActivity($conn, $user['sub'], 'USER_CREATE', "Created user: $full_name ($email)");
        
        sendResponse(true, ['user_id' => $userId], 'User created successfully', 201);
        
    } catch (PDOException $e) {
        error_log("User create error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// PUT - Update user
if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    $userId = isset($input['user_id']) ? intval($input['user_id']) : 0;
    $fullName = isset($input['full_name']) ? sanitize($input['full_name']) : '';
    $email = isset($input['email']) ? sanitize($input['email']) : '';
    $phone = isset($input['phone']) ? sanitize($input['phone']) : '';
    $address = isset($input['address']) ? sanitize($input['address']) : '';
    $role = isset($input['role']) ? sanitize($input['role']) : '';
    $password = isset($input['password']) ? $input['password'] : '';
    
    if ($userId <= 0) {
        sendResponse(false, null, 'User ID is required', 400);
    }
    
    // Prevent changing own role
    if ($userId == $user['sub'] && $role && $role !== 'admin') {
        sendResponse(false, null, 'Cannot change your own role', 403);
    }
    
    try {
        // Check if user exists
        $stmt = $conn->prepare("SELECT id, email FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $targetUser = $stmt->fetch();
        
        if (!$targetUser) {
            sendResponse(false, null, 'User not found', 404);
        }
        
        // Check email uniqueness if changed
        if ($email && $email !== $targetUser['email']) {
            $stmt = $conn->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
            $stmt->execute([$email, $userId]);
            if ($stmt->fetch()) {
                sendResponse(false, null, 'Email already in use', 409);
            }
        }
        
        // Build update query
        $updates = [];
        $params = [];
        
        if ($fullName) {
            $updates[] = "full_name = ?";
            $params[] = $fullName;
        }
        if ($email) {
            $updates[] = "email = ?";
            $params[] = $email;
        }
        if ($phone !== '') {
            $updates[] = "phone = ?";
            $params[] = $phone;
        }
        if ($address !== '') {
            $updates[] = "address = ?";
            $params[] = $address;
        }
        if ($role) {
            $updates[] = "role = ?";
            $params[] = $role;
        }
        if ($password) {
            if (strlen($password) < 6) {
                sendResponse(false, null, 'Password must be at least 6 characters', 400);
            }
            $updates[] = "password = ?";
            $params[] = password_hash($password, PASSWORD_BCRYPT);
        }
        
        if (empty($updates)) {
            sendResponse(false, null, 'No fields to update', 400);
        }
        
        $params[] = $userId;
        $sql = "UPDATE users SET " . implode(', ', $updates) . " WHERE id = ?";
        $stmt = $conn->prepare($sql);
        $stmt->execute($params);
        
        logActivity($conn, $user['sub'], 'USER_UPDATE', "Updated user ID: $userId");
        
        sendResponse(true, null, 'User updated successfully');
        
    } catch (PDOException $e) {
        error_log("User update error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// DELETE - Delete user
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $userId = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if ($userId <= 0) {
        sendResponse(false, null, 'User ID is required', 400);
    }
    
    // Prevent deleting self
    if ($userId == $user['sub']) {
        sendResponse(false, null, 'Cannot delete your own account', 403);
    }
    
    try {
        // Check if user exists
        $stmt = $conn->prepare("SELECT id, full_name, role FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        $targetUser = $stmt->fetch();
        
        if (!$targetUser) {
            sendResponse(false, null, 'User not found', 404);
        }
        
        // Delete user (cascade will handle related records)
        $stmt = $conn->prepare("DELETE FROM users WHERE id = ?");
        $stmt->execute([$userId]);
        
        logActivity($conn, $user['sub'], 'USER_DELETE', "Deleted user: {$targetUser['full_name']}");
        
        sendResponse(true, null, 'User deleted successfully');
        
    } catch (PDOException $e) {
        error_log("User delete error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

sendResponse(false, null, 'Method not allowed', 405);
?>
