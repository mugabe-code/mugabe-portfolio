<?php
/**
 * Authentication Middleware
 * JWT Token Verification & Role-Based Access Control
 */

require_once __DIR__ . '/../config/database.php';

class JWTAuth {
    
    /**
     * Generate JWT Token
     */
    public static function generateToken($userId, $email, $role) {
        $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
        $time = time();
        $payload = json_encode([
            'iss' => 'mugabe_portfolio', // Issuer
            'iat' => $time,              // Issued at
            'exp' => $time + JWT_EXPIRE, // Expiration
            'sub' => $userId,            // Subject (user ID)
            'email' => $email,
            'role' => $role
        ]);
        
        $base64Header = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));
        $base64Payload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($payload));
        
        $signature = hash_hmac('sha256', $base64Header . "." . $base64Payload, JWT_SECRET, true);
        $base64Signature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
        
        return $base64Header . "." . $base64Payload . "." . $base64Signature;
    }
    
    /**
     * Verify and Decode JWT Token
     */
    public static function verifyToken($token) {
        $parts = explode('.', $token);
        
        if (count($parts) !== 3) {
            return false;
        }
        
        $header = base64_decode(str_replace(['-', '_'], ['+', '/'], $parts[0]));
        $payload = base64_decode(str_replace(['-', '_'], ['+', '/'], $parts[1]));
        $signatureProvided = $parts[2];
        
        // Verify signature
        $signature = hash_hmac('sha256', $parts[0] . "." . $parts[1], JWT_SECRET, true);
        $base64Signature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
        
        if (!hash_equals($base64Signature, $signatureProvided)) {
            return false;
        }
        
        $payloadData = json_decode($payload, true);
        
        // Check expiration
        if (isset($payloadData['exp']) && $payloadData['exp'] < time()) {
            return false;
        }
        
        return $payloadData;
    }
    
    /**
     * Get token from headers
     */
    public static function getBearerToken() {
        $headers = null;
        
        if (isset($_SERVER['Authorization'])) {
            $headers = trim($_SERVER['Authorization']);
        } elseif (isset($_SERVER['HTTP_AUTHORIZATION'])) {
            $headers = trim($_SERVER['HTTP_AUTHORIZATION']);
        } elseif (function_exists('apache_request_headers')) {
            $requestHeaders = apache_request_headers();
            $requestHeaders = array_combine(
                array_map('ucwords', array_keys($requestHeaders)),
                array_values($requestHeaders)
            );
            if (isset($requestHeaders['Authorization'])) {
                $headers = trim($requestHeaders['Authorization']);
            }
        }
        
        if (!empty($headers) && preg_match('/Bearer\s+(\S+)/', $headers, $matches)) {
            return $matches[1];
        }
        
        return null;
    }
    
    /**
     * Authenticate user - Verify token and return user data
     */
    public static function authenticate() {
        $token = self::getBearerToken();
        
        if (!$token) {
            sendResponse(false, null, 'Access denied. No token provided.', 401);
        }
        
        $payload = self::verifyToken($token);
        
        if (!$payload) {
            sendResponse(false, null, 'Access denied. Invalid or expired token.', 401);
        }
        
        return $payload;
    }
    
    /**
     * Require Admin Role
     */
    public static function requireAdmin() {
        $user = self::authenticate();
        
        if ($user['role'] !== 'admin') {
            sendResponse(false, null, 'Access denied. Admin privileges required.', 403);
        }
        
        return $user;
    }
    
    /**
     * Require User Role (logged in)
     */
    public static function requireUser() {
        return self::authenticate();
    }
}

// Convenience functions for use in API endpoints
function auth() {
    return JWTAuth::authenticate();
}

function adminAuth() {
    return JWTAuth::requireAdmin();
}

function userAuth() {
    return JWTAuth::requireUser();
}
?>
