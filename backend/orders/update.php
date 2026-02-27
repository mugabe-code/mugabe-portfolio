<?php
/**
 * Order Update API Endpoint (Admin Only)
 * PUT /backend/orders/update.php?id={id}
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

$db = new Database();
$conn = $db->getConnection();

// Admin only
$user = adminAuth();

// Get order ID
$orderId = isset($_GET['id']) ? intval($_GET['id']) : 0;

if ($orderId <= 0) {
    sendResponse(false, null, 'Order ID is required', 400);
}

if ($_SERVER['REQUEST_METHOD'] !== 'PUT' && $_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, null, 'Method not allowed', 405);
}

$input = json_decode(file_get_contents('php://input'), true);

$status = isset($input['status']) ? sanitize($input['status']) : '';
$paymentStatus = isset($input['payment_status']) ? sanitize($input['payment_status']) : '';

$allowedStatuses = ['pending', 'processing', 'shipped', 'completed', 'cancelled'];
$allowedPaymentStatuses = ['pending', 'paid', 'failed'];

try {
    // Check if order exists
    $stmt = $conn->prepare("SELECT id, order_number, status FROM orders WHERE id = ?");
    $stmt->execute([$orderId]);
    $order = $stmt->fetch();
    
    if (!$order) {
        sendResponse(false, null, 'Order not found', 404);
    }
    
    $updates = [];
    $params = [];
    
    if (!empty($status) && in_array($status, $allowedStatuses)) {
        $updates[] = "status = ?";
        $params[] = $status;
    }
    
    if (!empty($paymentStatus) && in_array($paymentStatus, $allowedPaymentStatuses)) {
        $updates[] = "payment_status = ?";
        $params[] = $paymentStatus;
    }
    
    if (empty($updates)) {
        sendResponse(false, null, 'No valid fields to update', 400);
    }
    
    $params[] = $orderId;
    $sql = "UPDATE orders SET " . implode(', ', $updates) . " WHERE id = ?";
    $stmt = $conn->prepare($sql);
    $stmt->execute($params);
    
    // Get updated order
    $stmt = $conn->prepare("SELECT o.*, u.full_name as user_name, u.email as user_email 
                           FROM orders o 
                           JOIN users u ON o.user_id = u.id 
                           WHERE o.id = ?");
    $stmt->execute([$orderId]);
    $updatedOrder = $stmt->fetch();
    
    // Get order items
    $stmt = $conn->prepare("SELECT oi.*, p.name as product_name, p.image as product_image 
                           FROM order_items oi 
                           JOIN products p ON oi.product_id = p.id 
                           WHERE oi.order_id = ?");
    $stmt->execute([$orderId]);
    $updatedOrder['items'] = $stmt->fetchAll();
    
    logActivity($conn, $user['sub'], 'ORDER_UPDATE', "Updated order {$order['order_number']} status to: $status");
    
    sendResponse(true, $updatedOrder, 'Order updated successfully');
    
} catch (PDOException $e) {
    error_log("Order update error: " . $e->getMessage());
    sendResponse(false, null, 'An error occurred', 500);
}
?>
