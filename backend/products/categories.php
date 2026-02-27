<?php
/**
 * Categories API Endpoint
 * GET/POST /backend/products/categories.php
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

$db = new Database();
$conn = $db->getConnection();

// GET - List all categories (public)
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $stmt = $conn->prepare("SELECT c.*, COUNT(p.id) as product_count 
                               FROM categories c 
                               LEFT JOIN products p ON c.id = p.category_id AND p.status = 'active'
                               GROUP BY c.id 
                               ORDER BY c.name");
        $stmt->execute();
        $categories = $stmt->fetchAll();
        
        sendResponse(true, $categories, 'Categories retrieved successfully');
        
    } catch (PDOException $e) {
        error_log("Categories fetch error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// POST - Create new category (admin only)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $user = adminAuth();
    
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input) {
        $input = $_POST;
    }
    
    $name = isset($input['name']) ? sanitize($input['name']) : '';
    $description = isset($input['description']) ? sanitize($input['description']) : '';
    
    if (empty($name)) {
        sendResponse(false, null, 'Category name is required', 400);
    }
    
    try {
        // Check if category already exists
        $stmt = $conn->prepare("SELECT id FROM categories WHERE name = ?");
        $stmt->execute([$name]);
        if ($stmt->fetch()) {
            sendResponse(false, null, 'Category already exists', 409);
        }
        
        $stmt = $conn->prepare("INSERT INTO categories (name, description) VALUES (?, ?)");
        $stmt->execute([$name, $description]);
        
        $categoryId = $conn->lastInsertId();
        
        $stmt = $conn->prepare("SELECT * FROM categories WHERE id = ?");
        $stmt->execute([$categoryId]);
        $category = $stmt->fetch();
        
        logActivity($conn, $user['sub'], 'CATEGORY_CREATE', "Created category: $name");
        
        sendResponse(true, $category, 'Category created successfully', 201);
        
    } catch (PDOException $e) {
        error_log("Category create error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

sendResponse(false, null, 'Method not allowed', 405);
?>
