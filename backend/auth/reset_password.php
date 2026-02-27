<?php
/**
 * Reset Password Script
 * Run this to reset admin password
 */

require_once __DIR__ . '/../config/database.php';

$email = 'mugabeenock032@gmail.com';
$password = 'mugabe@1234';

try {
    $db = new Database();
    $conn = $db->getConnection();
    
    // Hash the password
    $hashedPassword = password_hash($password, PASSWORD_BCRYPT);
    
    // Update user password
    $stmt = $conn->prepare("UPDATE users SET password = ? WHERE email = ?");
    $stmt->execute([$hashedPassword, $email]);
    
    if ($stmt->rowCount() > 0) {
        echo "Password reset successfully!\n";
        echo "Email: $email\n";
        echo "Password: $password\n";
        echo "Hash: $hashedPassword\n";
    } else {
        echo "User not found or password unchanged.\n";
    }
    
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage() . "\n";
}
?>
