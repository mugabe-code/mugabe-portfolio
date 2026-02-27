<?php
/**
 * Admin Dashboard API Endpoint
 * GET /backend/admin/dashboard.php
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../middleware/auth.php';

$db = new Database();
$conn = $db->getConnection();

// Admin only
$user = adminAuth();

try {
    // Get statistics
    
    // Total users
    $stmt = $conn->query("SELECT COUNT(*) as total FROM users WHERE role = 'user'");
    $totalUsers = $stmt->fetch()['total'];
    
    // Total products
    $stmt = $conn->query("SELECT COUNT(*) as total FROM products WHERE status = 'active'");
    $totalProducts = $stmt->fetch()['total'];
    
    // Total orders
    $stmt = $conn->query("SELECT COUNT(*) as total FROM orders");
    $totalOrders = $stmt->fetch()['total'];
    
    // Total revenue
    $stmt = $conn->query("SELECT COALESCE(SUM(total_price), 0) as total FROM orders WHERE status != 'cancelled'");
    $totalRevenue = $stmt->fetch()['total'];
    
    // Orders by status
    $stmt = $conn->query("SELECT status, COUNT(*) as count FROM orders GROUP BY status");
    $ordersByStatus = $stmt->fetchAll();
    
    // Recent orders
    $stmt = $conn->query("SELECT o.*, u.full_name as user_name 
                         FROM orders o 
                         JOIN users u ON o.user_id = u.id 
                         ORDER BY o.created_at DESC 
                         LIMIT 5");
    $recentOrders = $stmt->fetchAll();
    
    // Recent users
    $stmt = $conn->query("SELECT id, full_name, email, created_at 
                         FROM users 
                         WHERE role = 'user'
                         ORDER BY created_at DESC 
                         LIMIT 5");
    $recentUsers = $stmt->fetchAll();
    
    // Sales by category
    $stmt = $conn->query("SELECT c.name, COUNT(oi.id) as items_sold, SUM(oi.quantity * oi.price) as revenue
                         FROM categories c
                         JOIN products p ON c.id = p.category_id
                         JOIN order_items oi ON p.id = oi.product_id
                         JOIN orders o ON oi.order_id = o.id AND o.status != 'cancelled'
                         GROUP BY c.id, c.name");
    $salesByCategory = $stmt->fetchAll();
    
    // Low stock products
    $stmt = $conn->query("SELECT id, name, stock FROM products WHERE stock <= 5 AND status = 'active' ORDER BY stock ASC LIMIT 5");
    $lowStockProducts = $stmt->fetchAll();
    
    // Recent activity logs
    $stmt = $conn->query("SELECT al.*, u.full_name as user_name 
                         FROM activity_logs al 
                         LEFT JOIN users u ON al.user_id = u.id 
                         ORDER BY al.created_at DESC 
                         LIMIT 10");
    $recentActivity = $stmt->fetchAll();
    
    sendResponse(true, [
        'statistics' => [
            'total_users' => $totalUsers,
            'total_products' => $totalProducts,
            'total_orders' => $totalOrders,
            'total_revenue' => $totalRevenue
        ],
        'orders_by_status' => $ordersByStatus,
        'recent_orders' => $recentOrders,
        'recent_users' => $recentUsers,
        'sales_by_category' => $salesByCategory,
        'low_stock_products' => $lowStockProducts,
        'recent_activity' => $recentActivity
    ], 'Dashboard data retrieved successfully');
    
} catch (PDOException $e) {
    error_log("Dashboard error: " . $e->getMessage());
    sendResponse(false, null, 'An error occurred', 500);
}
?>
