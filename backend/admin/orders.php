<?php
/**
 * Admin Orders Management API Endpoint
 * GET/PUT/DELETE /backend/admin/orders.php
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

$db = new Database();
$conn = $db->getConnection();

// Admin only
$user = adminAuth();

// GET - List all orders
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
        $limit = isset($_GET['limit']) ? min(50, max(1, intval($_GET['limit']))) : 20;
        $offset = ($page - 1) * $limit;
        $status = isset($_GET['status']) ? sanitize($_GET['status']) : '';
        $search = isset($_GET['search']) ? sanitize($_GET['search']) : '';
        
        $whereConditions = ["1=1"];
        $params = [];
        
        if ($status) {
            $whereConditions[] = "o.status = ?";
            $params[] = $status;
        }
        
        if ($search) {
            $whereConditions[] = "(o.order_number LIKE ? OR u.full_name LIKE ? OR u.email LIKE ?)";
            $params[] = "%$search%";
            $params[] = "%$search%";
            $params[] = "%$search%";
        }
        
        $whereClause = 'WHERE ' . implode(' AND ', $whereConditions);
        
        // Get total count
        $countSql = "SELECT COUNT(*) as total FROM orders o 
                     LEFT JOIN users u ON o.user_id = u.id 
                     $whereClause";
        $stmt = $conn->prepare($countSql);
        $stmt->execute($params);
        $total = $stmt->fetch()['total'];
        
        // Get orders with user info
        $sql = "SELECT o.id, o.order_number, o.total_price, o.status, o.payment_status, 
                       o.shipping_address, o.phone, o.notes, o.created_at,
                       u.id as user_id, u.full_name as user_name, u.email as user_email
                FROM orders o
                LEFT JOIN users u ON o.user_id = u.id
                $whereClause
                ORDER BY o.created_at DESC
                LIMIT ? OFFSET ?";
        
        $params[] = $limit;
        $params[] = $offset;
        
        $stmt = $conn->prepare($sql);
        $stmt->execute($params);
        $orders = $stmt->fetchAll();
        
        // Get order items for each order
        foreach ($orders as &$order) {
            $stmt = $conn->prepare("SELECT oi.*, p.name as product_name 
                                   FROM order_items oi 
                                   LEFT JOIN products p ON oi.product_id = p.id 
                                   WHERE oi.order_id = ?");
            $stmt->execute([$order['id']]);
            $order['items'] = $stmt->fetchAll();
        }
        
        sendResponse(true, [
            'orders' => $orders,
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total' => $total,
                'total_pages' => ceil($total / $limit)
            ]
        ], 'Orders retrieved successfully');
        
    } catch (PDOException $e) {
        error_log("Orders fetch error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// PUT - Update order status
if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    $orderId = isset($input['order_id']) ? intval($input['order_id']) : 0;
    $status = isset($input['status']) ? sanitize($input['status']) : '';
    $paymentStatus = isset($input['payment_status']) ? sanitize($input['payment_status']) : '';
    
    if ($orderId <= 0) {
        sendResponse(false, null, 'Order ID is required', 400);
    }
    
    if (!$status && !$paymentStatus) {
        sendResponse(false, null, 'Status or payment status is required', 400);
    }
    
    try {
        // Check if order exists
        $stmt = $conn->prepare("SELECT id, order_number, status FROM orders WHERE id = ?");
        $stmt->execute([$orderId]);
        $order = $stmt->fetch();
        
        if (!$order) {
            sendResponse(false, null, 'Order not found', 404);
        }
        
        // Build update query
        $updates = [];
        $params = [];
        
        if ($status) {
            $updates[] = "status = ?";
            $params[] = $status;
        }
        
        if ($paymentStatus) {
            $updates[] = "payment_status = ?";
            $params[] = $paymentStatus;
        }
        
        $params[] = $orderId;
        
        $sql = "UPDATE orders SET " . implode(', ', $updates) . " WHERE id = ?";
        $stmt = $conn->prepare($sql);
        $stmt->execute($params);
        
        logActivity($conn, $user['sub'], 'ORDER_UPDATE', "Updated order {$order['order_number']} status to $status");
        
        sendResponse(true, null, 'Order updated successfully');
        
    } catch (PDOException $e) {
        error_log("Order update error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

// DELETE - Delete order
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $orderId = isset($_GET['id']) ? intval($_GET['id']) : 0;
    
    if ($orderId <= 0) {
        sendResponse(false, null, 'Order ID is required', 400);
    }
    
    try {
        // Check if order exists
        $stmt = $conn->prepare("SELECT id, order_number FROM orders WHERE id = ?");
        $stmt->execute([$orderId]);
        $order = $stmt->fetch();
        
        if (!$order) {
            sendResponse(false, null, 'Order not found', 404);
        }
        
        // Delete order items first (cascade should handle this, but just to be safe)
        $stmt = $conn->prepare("DELETE FROM order_items WHERE order_id = ?");
        $stmt->execute([$orderId]);
        
        // Delete order
        $stmt = $conn->prepare("DELETE FROM orders WHERE id = ?");
        $stmt->execute([$orderId]);
        
        logActivity($conn, $user['sub'], 'ORDER_DELETE', "Deleted order: {$order['order_number']}");
        
        sendResponse(true, null, 'Order deleted successfully');
        
    } catch (PDOException $e) {
        error_log("Order delete error: " . $e->getMessage());
        sendResponse(false, null, 'An error occurred', 500);
    }
}

sendResponse(false, null, 'Method not allowed', 405);
?>
