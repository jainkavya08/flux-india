<?php
// Mock session
session_start();
$_SESSION['admin_logged_in'] = true;
$_SESSION['admin_user'] = 'testadmin';
$_SESSION['last_activity'] = time();

$_SERVER['REQUEST_METHOD'] = 'GET';
$_GET['limit'] = 5;

ob_start();
require_once __DIR__ . '/api/admin-clients.php';
$output = ob_get_clean();
echo "Status code: " . http_response_code() . "\n";
echo "Output: " . substr($output, 0, 500) . "...\n";
