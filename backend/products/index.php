<?php
/**
 * Products API Endpoint
 * GET/POST /backend/products/index.php
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

$db = new Database();
$conn = $db->getConnection();

// GET - List all products (public)
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        // Get query parameters
        $category = isset($_GET['category']) ? intval($_GET['category']) : null;
        $search = isset($_GET['search']) ? sanitize($_GET['search']) : '';
        $featured = isset($_GET['featured']) ? true : null;
        $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
        $limit = isset($_GET['limit']) ? min(50, max(1, intval($_GET['limit']))) : 12;
        $offset = ($page - 1) * $limit;
        
        // Build query
        $whereConditions = ["p.status = 'active'"];
        $params = [];
        
        if ($category) {
            $whereConditions[] = "p.category_id = ?";
            $params[] = $category;
        }
        
        if ($search) {
            $whereConditions[] = "(p.name LIKE ? OR p.description LIKE ?)";
            $params[] = "%$search%";
            $params[] = "%$search%";
        }
        
        if ($featured !== null) {
            $whereConditions[] = "p.featured = 1";
        }
        
        $whereClause = implode(' AND ', $whereConditions);
        
        // Get total count
        $countSql = "SELECT COUNT(*) as total FROM products p WHERE $whereClause";
        $stmt = $conn->prepare($countSql);
        $stmt->execute($params);
        $total = $stmt->fetch()['total'];
        
        // Get products
        $sql = "SELECT p.*, c.name as category_name 
                FROM products p 
                LEFT JOIN categories c ON p.category_id = c.id 
                WHERE $whereClause 
                ORDER BY p.featured DESC, p.created_at DESC 
                LIMIT ? OFFSET ?";
        
        $params[] = $limit;
        $params[] = $offset;
        
        $stmt = $conn->prepare($sql);
        $stmt->execute($params);
        $products = $stmt->fetchAll();
        
        sendResponse(true, [
            'products' => $products,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total' => $total,
                'total_pages' => ceil($total / $limit)
            ]
        ], 'Products retrieved successfully');
        
    } catch (PDOException $e) {
        error_log("Products fetch error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// POST - Create new product (admin only)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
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
    $featured = isset($input['featured']) ? 1 : 0;
    
    // Validation
    if (empty($name) || $price <= 0 || $categoryId <= 0) {
        sendResponse(false, null, 'Name, price, and category are required', 400);
    }
    
    try {
        // Check if SKU already exists
        if (!empty($sku)) {
            $stmt = $conn->prepare("SELECT id FROM products WHERE sku = ?");
            $stmt->execute([$sku]);
            if ($stmt->fetch()) {
                sendResponse(false, null, 'SKU already exists', 409);
            }
        }
        
        // Handle image upload
        $imagePath = null;
        if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
            $uploadDir = __DIR__ . '/../uploads/products/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0755, true);
            }
            
            $fileName = uniqid() . '_' . basename($_FILES['image']['name']);
            $targetPath = $uploadDir . $fileName;
            
            $allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
            if (!in_array($_FILES['image']['type'], $allowedTypes)) {
                sendResponse(false, null, 'Invalid image type. Only JPG, PNG, GIF, WEBP allowed', 400);
            }
            
            if (move_uploaded_file($_FILES['image']['tmp_name'], $targetPath)) {
                $imagePath = 'uploads/products/' . $fileName;
            }
        }
        
        $stmt = $conn->prepare("INSERT INTO products (name, description, price, image, category_id, stock, sku, featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([$name, $description, $price, $imagePath, $categoryId, $stock, $sku, $featured]);
        
        $productId = $conn->lastInsertId();
        
        // Get created product
        $stmt = $conn->prepare("SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?");
        $stmt->execute([$productId]);
        $product = $stmt->fetch();
        
        logActivity($conn, $user['sub'], 'PRODUCT_CREATE', "Created product: $name");
        
        sendResponse(true, $product, 'Product created successfully', 201);
        
    } catch (PDOException $e) {
        error_log("Product create error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

sendResponse(false, null, 'Method not allowed', 405);
?>
