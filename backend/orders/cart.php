<?php
/**
 * Shopping Cart API Endpoint
 * GET/POST/PUT/DELETE /backend/orders/cart.php
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

$db = new Database();
$conn = $db->getConnection();

// Authenticate user
$user = userAuth();
$userId = $user['sub'];

// GET - Get cart items
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $stmt = $conn->prepare("SELECT c.*, p.name, p.price, p.image, p.stock, cat.name as category_name 
                               FROM cart c 
                               JOIN products p ON c.product_id = p.id 
                               LEFT JOIN categories cat ON p.category_id = cat.id
                               WHERE c.user_id = ? AND p.status = 'active'");
        $stmt->execute([$userId]);
        $cartItems = $stmt->fetchAll();
        
        // Calculate totals
        $total = 0;
        $itemCount = 0;
        foreach ($cartItems as $item) {
            $total += $item['price'] * $item['quantity'];
            $itemCount += $item['quantity'];
        }
        
        sendResponse(true, [
            'items' => $cartItems,
            'summary' => [
                'item_count' => $itemCount,
                'total' => $total
            ]
        ], 'Cart retrieved successfully');
        
    } catch (PDOException $e) {
        error_log("Cart fetch error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// POST - Add item to cart
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    if (!$input) {
        $input = $_POST;
    }
    
    $productId = isset($input['product_id']) ? intval($input['product_id']) : 0;
    $quantity = isset($input['quantity']) ? max(1, intval($input['quantity'])) : 1;
    
    if ($productId <= 0) {
        sendResponse(false, null, 'Product ID is required', 400);
    }
    
    try {
        // Check if product exists and has stock
        $stmt = $conn->prepare("SELECT id, stock, status FROM products WHERE id = ?");
        $stmt->execute([$productId]);
        $product = $stmt->fetch();
        
        if (!$product) {
            sendResponse(false, null, 'Product not found', 404);
        }
        
        if ($product['status'] !== 'active') {
            sendResponse(false, null, 'Product is not available', 400);
        }
        
        if ($product['stock'] < $quantity) {
            sendResponse(false, null, 'Insufficient stock', 400);
        }
        
        // Check if item already in cart
        $stmt = $conn->prepare("SELECT id, quantity FROM cart WHERE user_id = ? AND product_id = ?");
        $stmt->execute([$userId, $productId]);
        $existingItem = $stmt->fetch();
        
        if ($existingItem) {
            // Update quantity
            $newQuantity = $existingItem['quantity'] + $quantity;
            if ($newQuantity > $product['stock']) {
                sendResponse(false, null, 'Cannot add more than available stock', 400);
            }
            
            $stmt = $conn->prepare("UPDATE cart SET quantity = ? WHERE id = ?");
            $stmt->execute([$newQuantity, $existingItem['id']]);
        } else {
            // Add new item
            $stmt = $conn->prepare("INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)");
            $stmt->execute([$userId, $productId, $quantity]);
        }
        
        sendResponse(true, null, 'Item added to cart');
        
    } catch (PDOException $e) {
        error_log("Cart add error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// PUT - Update cart item quantity
if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    $cartId = isset($input['cart_id']) ? intval($input['cart_id']) : 0;
    $quantity = isset($input['quantity']) ? intval($input['quantity']) : 0;
    
    if ($cartId <= 0 || $quantity < 0) {
        sendResponse(false, null, 'Cart ID and valid quantity are required', 400);
    }
    
    try {
        // Verify cart item belongs to user
        $stmt = $conn->prepare("SELECT c.id, p.stock FROM cart c JOIN products p ON c.product_id = p.id WHERE c.id = ? AND c.user_id = ?");
        $stmt->execute([$cartId, $userId]);
        $item = $stmt->fetch();
        
        if (!$item) {
            sendResponse(false, null, 'Cart item not found', 404);
        }
        
        if ($quantity > $item['stock']) {
            sendResponse(false, null, 'Quantity exceeds available stock', 400);
        }
        
        if ($quantity === 0) {
            // Remove item
            $stmt = $conn->prepare("DELETE FROM cart WHERE id = ?");
            $stmt->execute([$cartId]);
        } else {
            // Update quantity
            $stmt = $conn->prepare("UPDATE cart SET quantity = ? WHERE id = ?");
            $stmt->execute([$quantity, $cartId]);
        }
        
        sendResponse(true, null, 'Cart updated');
        
    } catch (PDOException $e) {
        error_log("Cart update error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// DELETE - Remove item from cart
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $cartId = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if ($cartId <= 0) {
        sendResponse(false, null, 'Cart ID is required', 400);
    }
    
    try {
        // Verify cart item belongs to user
        $stmt = $conn->prepare("SELECT id FROM cart WHERE id = ? AND user_id = ?");
        $stmt->execute([$cartId, $userId]);
        if (!$stmt->fetch()) {
            sendResponse(false, null, 'Cart item not found', 404);
        }
        
        $stmt = $conn->prepare("DELETE FROM cart WHERE id = ?");
        $stmt->execute([$cartId]);
        
        sendResponse(true, null, 'Item removed from cart');
        
    } catch (PDOException $e) {
        error_log("Cart delete error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

sendResponse(false, null, 'Method not allowed', 405);
?>
