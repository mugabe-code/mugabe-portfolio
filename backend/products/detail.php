<?php
/**
 * Product Detail API Endpoint
 * GET/PUT/DELETE /backend/products/detail.php?id={id}
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

$db = new Database();
$conn = $db->getConnection();

// Get product ID
$productId = isset($_GET['id']) ? intval($_GET['id']) : 0;

if ($productId <= 0) {
    sendResponse(false, null, 'Product ID is required', 400);
}

// GET - Get single product (public)
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $stmt = $conn->prepare("SELECT p.*, c.name as category_name 
                               FROM products p 
                               LEFT JOIN categories c ON p.category_id = c.id 
                               WHERE p.id = ? AND p.status = 'active'");
        $stmt->execute([$productId]);
        $product = $stmt->fetch();
        
        if (!$product) {
            sendResponse(false, null, 'Product not found', 404);
        }
        
        sendResponse(true, $product, 'Product retrieved successfully');
        
    } catch (PDOException $e) {
        error_log("Product fetch error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// PUT - Update product (admin only)
if ($_SERVER['REQUEST_METHOD'] === 'PUT' || $_SERVER['REQUEST_METHOD'] === 'POST') {
    $user = adminAuth();
    
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input) {
        $input = $_POST;
    }
    
    $name = isset($input['name']) ? sanitize($input['name']) : '';
    $description = isset($input['description']) ? sanitize($input['description']) : '';
    $price = isset($input['price']) ? floatval($input['price']) : 0;
    $categoryId = isset($input['category_id']) ? intval($input['category_id']) : 0;
    $stock = isset($input['stock']) ? intval($input['stock']) : 0;
    $sku = isset($input['sku']) ? sanitize($input['sku']) : '';
    $status = isset($input['status']) ? sanitize($input['status']) : 'active';
    $featured = isset($input['featured']) ? 1 : 0;
    
    try {
        // Check if product exists
        $stmt = $conn->prepare("SELECT id FROM products WHERE id = ?");
        $stmt->execute([$productId]);
        if (!$stmt->fetch()) {
            sendResponse(false, null, 'Product not found', 404);
        }
        
        // Check if SKU already exists (if changed)
        if (!empty($sku)) {
            $stmt = $conn->prepare("SELECT id FROM products WHERE sku = ? AND id != ?");
            $stmt->execute([$sku, $productId]);
            if ($stmt->fetch()) {
                sendResponse(false, null, 'SKU already exists', 409);
            }
        }
        
        // Build update query
        $updates = [];
        $params = [];
        
        if (!empty($name)) {
            $updates[] = "name = ?";
            $params[] = $name;
        }
        if (isset($input['description'])) {
            $updates[] = "description = ?";
            $params[] = $description;
        }
        if ($price > 0) {
            $updates[] = "price = ?";
            $params[] = $price;
        }
        if ($categoryId > 0) {
            $updates[] = "category_id = ?";
            $params[] = $categoryId;
        }
        if (isset($input['stock'])) {
            $updates[] = "stock = ?";
            $params[] = $stock;
        }
        if (isset($input['sku'])) {
            $updates[] = "sku = ?";
            $params[] = $sku;
        }
        if (isset($input['status'])) {
            $updates[] = "status = ?";
            $params[] = $status;
        }
        if (isset($input['featured'])) {
            $updates[] = "featured = ?";
            $params[] = $featured;
        }
        
        // Handle image upload
        if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = __DIR__ . '/../uploads/products/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0755, true);
            }
            
            $fileName = uniqid() . '_' . basename($_FILES['image']['name']);
            $targetPath = $uploadDir . $fileName;
            
            $allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
            if (!in_array($_FILES['image']['type'], $allowedTypes)) {
                sendResponse(false, null, 'Invalid image type', 400);
            }
            
            if (move_uploaded_file($_FILES['image']['tmp_name'], $targetPath)) {
                $updates[] = "image = ?";
                $params[] = 'uploads/products/' . $fileName;
            }
        }
        
        if (empty($updates)) {
            sendResponse(false, null, 'No fields to update', 400);
        }
        
        $params[] = $productId;
        $sql = "UPDATE products SET " . implode(', ', $updates) . " WHERE id = ?";
        $stmt = $conn->prepare($sql);
        $stmt->execute($params);
        
        // Get updated product
        $stmt = $conn->prepare("SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?");
        $stmt->execute([$productId]);
        $product = $stmt->fetch();
        
        logActivity($conn, $user['sub'], 'PRODUCT_UPDATE', "Updated product ID: $productId");
        
        sendResponse(true, $product, 'Product updated successfully');
        
    } catch (PDOException $e) {
        error_log("Product update error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// DELETE - Delete product (admin only)
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $user = adminAuth();
    
    try {
        // Check if product exists
        $stmt = $conn->prepare("SELECT id, name FROM products WHERE id = ?");
        $stmt->execute([$productId]);
        $product = $stmt->fetch();
        
        if (!$product) {
            sendResponse(false, null, 'Product not found', 404);
        }
        
        // Soft delete - set status to inactive
        $stmt = $conn->prepare("UPDATE products SET status = 'inactive' WHERE id = ?");
        $stmt->execute([$productId]);
        
        logActivity($conn, $user['sub'], 'PRODUCT_DELETE', "Deleted product: {$product['name']}");
        
        sendResponse(true, null, 'Product deleted successfully');
        
    } catch (PDOException $e) {
        error_log("Product delete error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

sendResponse(false, null, 'Method not allowed', 405);
?>
