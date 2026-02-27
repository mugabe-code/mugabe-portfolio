<?php
/**
 * Create Order API Endpoint
 * POST /backend/orders/create.php
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

// Only accept POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, null, 'Method not allowed', 405);
}

// Get authenticated user
$user = userAuth();

// Get JSON input
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    $input = $_POST;
}

// Validate input
$items = isset($input['items']) ? $input['items'] : [];
$shippingAddress = isset($input['shipping_address']) ? sanitize($input['shipping_address']) : '';
$phone = isset($input['phone']) ? sanitize($input['phone']) : '';
$notes = isset($input['notes']) ? sanitize($input['notes']) : '';

if (empty($items) || !is_array($items)) {
    sendResponse(false, null, 'Order items are required', 400);
}

if (empty($shippingAddress)) {
    sendResponse(false, null, 'Shipping address is required', 400);
}

if (empty($phone)) {
    sendResponse(false, null, 'Phone number is required', 400);
}

try {
    $db = new Database();
    $conn = $db->getConnection();
    
    // Start transaction
    $conn->beginTransaction();
    
    // Calculate total price and validate items
    $totalPrice = 0;
    $orderItems = [];
    
    foreach ($items as $item) {
        $productId = isset($item['product_id']) ? intval($item['product_id']) : 0;
        $quantity = isset($item['quantity']) ? intval($item['quantity']) : 0;
        
        if ($productId <= 0 || $quantity <= 0) {
            $conn->rollBack();
            sendResponse(false, null, 'Invalid item data', 400);
        }
        
        // Get product details
        $stmt = $conn->prepare("SELECT id, name, price, stock FROM products WHERE id = ? AND status = 'active'");
        $stmt->execute([$productId]);
        $product = $stmt->fetch();
        
        if (!$product) {
            $conn->rollBack();
            sendResponse(false, null, "Product not found or inactive: $productId", 404);
        }
        
        if ($product['stock'] < $quantity) {
            $conn->rollBack();
            sendResponse(false, null, "Insufficient stock for: {$product['name']}", 400);
        }
        
        $itemPrice = $product['price'] * $quantity;
        $totalPrice += $itemPrice;
        
        $orderItems[] = [
            'product_id' => $productId,
            'quantity' => $quantity,
            'price' => $product['price']
        ];
    }
    
    // Generate order number
    $orderNumber = generateOrderNumber();
    
    // Create order
    $stmt = $conn->prepare("INSERT INTO orders (user_id, order_number, total_price, status, payment_status, shipping_address, phone, notes) VALUES (?, ?, ?, 'pending', 'pending', ?, ?, ?)");
    $stmt->execute([$user['sub'], $orderNumber, $totalPrice, $shippingAddress, $phone, $notes]);
    
    $orderId = $conn->lastInsertId();
    
    // Insert order items
    $stmt = $conn->prepare("INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)");
    foreach ($orderItems as $item) {
        $stmt->execute([$orderId, $item['product_id'], $item['quantity'], $item['price']]);
        
        // Update product stock
        $updateStock = $conn->prepare("UPDATE products SET stock = stock - ? WHERE id = ?");
        $updateStock->execute([$item['quantity'], $item['product_id']]);
    }
    
    // Clear user cart after order
    $stmt = $conn->prepare("DELETE FROM cart WHERE user_id = ?");
    $stmt->execute([$user['sub']]);
    
    // Commit transaction
    $conn->commit();
    
    // Log activity
    logActivity($conn, $user['sub'], 'ORDER_CREATE', "Created order: $orderNumber");
    
    sendResponse(true, [
        'order_id' => $orderId,
        'order_number' => $orderNumber,
        'total_price' => $totalPrice
    ], 'Order created successfully', 201);
    
} catch (PDOException $e) {
    if (isset($conn)) {
        $conn->rollBack();
    }
    error_log("Order create error: " . $e->getMessage());
    sendResponse(false, null, 'An error occurred while creating order', 500);
}
?>
