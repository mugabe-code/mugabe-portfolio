<?php
/**
 * Create Admin User Script
 */

require_once __DIR__ . '/../config/database.php';

$email = 'mugabeenock032@gmail.com';
$password = 'mugabe@1234';
$fullName = 'Mugabe Enock';

try {
    $db = new Database();
    $conn = $db->getConnection();
    
    // Hash the password
    $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
    
    // Insert admin user
    $stmt = $conn->prepare("INSERT INTO users (full_name, email, password, role, phone, address) VALUES (?, ?, ?, 'admin', '+256700000000', 'Kampala, Uganda') ON DUPLICATE KEY UPDATE password = ?");
    $stmt->execute([$fullName, $email, $hashedPassword, $hashedPassword]);
    
    echo "Admin user created/updated successfully!\n";
    echo "Email: $email\n";
    echo "Password: $password\n";
    
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>
