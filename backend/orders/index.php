<?php
/**
 * User Orders API Endpoint
 * GET /backend/orders/index.php
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

// Only accept GET requests
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendResponse(false, null, 'Method not allowed', 405);
}

// Get authenticated user
$user = userAuth();

try {
    $db = new Database();
    $conn = $db->getConnection();
    
    $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
    $limit = isset($_GET['limit']) ? min(50, max(1, intval($_GET['limit']))) : 20;
    $offset = ($page - 1) * $limit;
    $status = isset($_GET['status']) ? sanitize($_GET['status']) : '';
    
    $whereConditions = ["o.user_id = ?"];
    $params = [$user['sub']];
    
    if ($status) {
        $whereConditions[] = "o.status = ?";
        $params[] = $status;
    }
    
    $whereClause = 'WHERE ' . implode(' AND ', $whereConditions);
    
    // Get total count
    $countSql = "SELECT COUNT(*) as total FROM orders o $whereClause";
    $stmt = $conn->prepare($countSql);
    $stmt->execute($params);
    $total = $stmt->fetch()['total'];
    
    // Get orders
    $sql = "SELECT o.id, o.order_number, o.total_price, o.status, o.payment_status, 
                   o.shipping_address, o.phone, o.notes, o.created_at
            FROM orders o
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
        $stmt = $conn->prepare("SELECT oi.*, p.name as product_name, p.image as product_image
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
?>
