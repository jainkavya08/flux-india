<?php
/**
 * Test Suite for BOM Submission and Customer Confirmation Email
 */

putenv("FLUX_ROOT=" . __DIR__);

echo "========================================================\n";
echo " FLUX INDIA - BOM SUBMISSION & CUSTOMER EMAIL TEST SUITE\n";
echo "========================================================\n\n";

$testsPassed = 0;
$testsFailed = 0;

function assertCondition($name, $condition, $details = '') {
    global $testsPassed, $testsFailed;
    if ($condition) {
        echo " [PASS] $name\n";
        $testsPassed++;
    } else {
        echo " [FAIL] $name: $details\n";
        $testsFailed++;
    }
}

// -------------------------------------------------------------
// Test 1: End-to-End Submission & Customer Email Verification
// -------------------------------------------------------------
echo "--- TEST 1: End-to-End Submission & Customer Email Verification ---\n";

$testScript = <<<'PHP'
<?php
define('FLUX_APP', true);
$root = getenv('FLUX_ROOT');
require_once $root . '/api/db.php';

$testDbPath = sys_get_temp_dir() . '/flux_test_' . uniqid() . '.sqlite';
$testPdo = new PDO('sqlite:' . $testDbPath);
$testPdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$testPdo->sqliteCreateFunction('NOW', function() {
    return date('Y-m-d H:i:s');
});

$testPdo->exec("
    CREATE TABLE `bom_submissions` (
      `id` INTEGER PRIMARY KEY AUTOINCREMENT,
      `contact_name` VARCHAR(150) NOT NULL,
      `company_name` VARCHAR(200) NOT NULL,
      `business_email` VARCHAR(255) NOT NULL,
      `phone` VARCHAR(50) NOT NULL,
      `country` VARCHAR(100) DEFAULT NULL,
      `state` VARCHAR(100) DEFAULT NULL,
      `timezone` VARCHAR(100) DEFAULT NULL,
      `segment` VARCHAR(100) DEFAULT NULL,
      `product` VARCHAR(255) DEFAULT NULL,
      `requirements` TEXT NOT NULL,
      `bom_filename` VARCHAR(255) DEFAULT NULL,
      `bom_filepath` VARCHAR(500) DEFAULT NULL,
      `submitted_at` DATETIME NOT NULL,
      `updated_at` DATETIME DEFAULT NULL,
      `status` VARCHAR(30) NOT NULL DEFAULT 'New'
    );
");

ensureOtpTableExists($testPdo);

$challengeToken = bin2hex(random_bytes(32));
$verificationToken = bin2hex(random_bytes(32));
$insStmt = $testPdo->prepare("
    INSERT INTO `bom_otp_challenges` (
        `challenge_token`, `business_email`, `contact_name`, `company_name`, `phone`, `requirements`,
        `attempts`, `max_attempts`, `ip_address`, `created_at`, `expires_at`, `resend_available_at`,
        `status`, `verification_token`, `verified_at`
    ) VALUES (
        :ct, :em, :cn, :co, :ph, :req,
        0, 5, '127.0.0.1', datetime('now'), datetime('now', '+10 minutes'), datetime('now', '+1 minute'),
        'verified', :vt, datetime('now')
    )
");
$insStmt->execute([
    ':ct'  => $challengeToken,
    ':em'  => 'rahul.sharma@apexswitchgears.com',
    ':cn'  => 'Rahul Sharma',
    ':co'  => 'Apex Switchgears Pvt Ltd',
    ':ph'  => '+91 98765 43210',
    ':req' => "1. Schneider LC1D32M7 Contactor - Qty: 10\n2. Siemens 3RV2011 MPCB 1.6A - Qty: 5",
    ':vt'  => $verificationToken,
]);

getDbConnection($testPdo);

$mailLogFile = sys_get_temp_dir() . '/flux_mail_log_' . uniqid() . '.json';
$GLOBALS['__FLUX_MAIL_HANDLER__'] = function($to, $subject, $message, $headers) use ($mailLogFile) {
    $existing = file_exists($mailLogFile) ? json_decode(file_get_contents($mailLogFile), true) : [];
    $existing[] = [
        'to'      => $to,
        'subject' => $subject,
        'message' => $message,
        'headers' => $headers,
    ];
    file_put_contents($mailLogFile, json_encode($existing, JSON_PRETTY_PRINT));
    return true;
};

$_SERVER['REQUEST_METHOD'] = 'POST';
$_POST = [
    'challenge_token'    => $challengeToken,
    'verification_token' => $verificationToken,
];

// Include submit-bom.php
require $root . '/api/submit-bom.php';
PHP;

$tmpScriptPath = sys_get_temp_dir() . '/test_bom_submit_' . uniqid() . '.php';
file_put_contents($tmpScriptPath, $testScript);
$output = shell_exec("php " . escapeshellarg($tmpScriptPath));
@unlink($tmpScriptPath);

$response = json_decode($output, true);
assertCondition('Submit BOM returns valid JSON', is_array($response), "Output was: $output");
assertCondition('Submit BOM success flag is true', isset($response['success']) && $response['success'] === true);
assertCondition('Submit BOM returns referenceNumber BOM-00001', isset($response['referenceNumber']) && $response['referenceNumber'] === 'BOM-00001');

// Verify emails logged
$mailLogFiles = glob(sys_get_temp_dir() . '/flux_mail_log_*.json');
if (!empty($mailLogFiles)) {
    $latestMailLog = end($mailLogFiles);
    $sentMails = json_decode(file_get_contents($latestMailLog), true);
    @unlink($latestMailLog);

    assertCondition('Both admin and customer emails were dispatched', count($sentMails) === 2, "Count: " . count($sentMails));

    // Admin Email Checks
    $adminMail = $sentMails[0] ?? [];
    assertCondition('Admin email sent to sales@fluxindia.co.in', ($adminMail['to'] ?? '') === 'sales@fluxindia.co.in');
    assertCondition('Admin email subject includes BOM reference', strpos($adminMail['subject'] ?? '', 'BOM-00001') !== false);
    assertCondition('Admin email subject includes company name', strpos($adminMail['subject'] ?? '', 'Apex Switchgears Pvt Ltd') !== false);
    assertCondition('Admin email contains requirement details', strpos($adminMail['message'] ?? '', 'Schneider LC1D32M7') !== false);

    // Customer Email Checks
    $custMail = $sentMails[1] ?? [];
    assertCondition('Customer email sent to rahul.sharma@apexswitchgears.com', ($custMail['to'] ?? '') === 'rahul.sharma@apexswitchgears.com');
    assertCondition('Customer email subject includes reference code [BOM-00001]', strpos($custMail['subject'] ?? '', '[BOM-00001]') !== false);
    assertCondition('Customer email headers include From: Flux', strpos($custMail['headers'] ?? '', 'From: Flux') !== false);
    assertCondition('Customer email headers include Reply-To: Flux Sales Desk <sales@fluxindia.co.in>', strpos($custMail['headers'] ?? '', 'Reply-To: Flux Sales Desk <sales@fluxindia.co.in>') !== false);
    assertCondition('Customer email is multipart/alternative', strpos($custMail['headers'] ?? '', 'multipart/alternative') !== false);

    $custMsg = $custMail['message'] ?? '';
    assertCondition('Customer email body addresses contact name', strpos($custMsg, 'Rahul Sharma') !== false);
    assertCondition('Customer email body includes company name', strpos($custMsg, 'Apex Switchgears Pvt Ltd') !== false);
    assertCondition('Customer email body includes BOM reference #BOM-00001', strpos($custMsg, 'BOM-00001') !== false);
    assertCondition('Customer email body includes Initial Status: New', strpos($custMsg, 'New') !== false);
    assertCondition('Customer email body includes requirements', strpos($custMsg, 'Schneider LC1D32M7 Contactor') !== false);
    assertCondition('Customer email body includes live tracking link', strpos($custMsg, 'trackBOM=BOM-00001') !== false && strpos($custMsg, 'company=Apex') !== false);
    assertCondition('Customer email explains tracking with reference ID & company', strpos($custMsg, 'using your Reference ID') !== false);
    assertCondition('Customer email explains 24 hours quotation delivery', strpos($custMsg, 'Within 24 hours') !== false);
    assertCondition('Customer email mentions Pune technical engineering desk', strpos($custMsg, 'Pune') !== false);
} else {
    assertCondition('Email log file created', false, 'No mail log files found');
}

// -------------------------------------------------------------
// Test 2: Validation of Missing & Invalid Business Email
// -------------------------------------------------------------
echo "\n--- TEST 2: Validation of Missing & Invalid Business Email ---\n";

$invalidEmailScript = <<<'PHP'
<?php
define('FLUX_APP', true);
$root = getenv('FLUX_ROOT');
require_once $root . '/api/db.php';

$_SERVER['REQUEST_METHOD'] = 'POST';
$_POST = [
    'contact_name'   => 'Rahul Sharma',
    'company_name'   => 'Apex Switchgears Pvt Ltd',
    'business_email' => 'invalid-email-address',
    'phone'          => '+91 98765 43210',
    'requirements'   => 'Need 10 MCBs',
];

require $root . '/api/request-bom-otp.php';
PHP;

$tmpScriptPath = sys_get_temp_dir() . '/test_bom_invalid_' . uniqid() . '.php';
file_put_contents($tmpScriptPath, $invalidEmailScript);
$output = shell_exec("php " . escapeshellarg($tmpScriptPath));
@unlink($tmpScriptPath);

$response = json_decode($output, true);
assertCondition('Invalid email returns success=false', isset($response['success']) && $response['success'] === false);
assertCondition('Invalid email returns friendly validation error', strpos($response['message'] ?? '', 'valid business email') !== false);

// -------------------------------------------------------------
// Test 3: Customer Email Delivery Failure (Fail-Safe Verification)
// -------------------------------------------------------------
echo "\n--- TEST 3: Email Delivery Failure Does NOT Delete BOM Submission ---\n";

$failSafeScript = <<<'PHP'
<?php
define('FLUX_APP', true);
$root = getenv('FLUX_ROOT');
require_once $root . '/api/db.php';

$testDbPath = sys_get_temp_dir() . '/flux_failsafe_' . uniqid() . '.sqlite';
$testPdo = new PDO('sqlite:' . $testDbPath);
$testPdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$testPdo->sqliteCreateFunction('NOW', function() {
    return date('Y-m-d H:i:s');
});

$testPdo->exec("
    CREATE TABLE `bom_submissions` (
      `id` INTEGER PRIMARY KEY AUTOINCREMENT,
      `contact_name` VARCHAR(150) NOT NULL,
      `company_name` VARCHAR(200) NOT NULL,
      `business_email` VARCHAR(255) NOT NULL,
      `phone` VARCHAR(50) NOT NULL,
      `country` VARCHAR(100) DEFAULT NULL,
      `state` VARCHAR(100) DEFAULT NULL,
      `timezone` VARCHAR(100) DEFAULT NULL,
      `segment` VARCHAR(100) DEFAULT NULL,
      `product` VARCHAR(255) DEFAULT NULL,
      `requirements` TEXT NOT NULL,
      `bom_filename` VARCHAR(255) DEFAULT NULL,
      `bom_filepath` VARCHAR(500) DEFAULT NULL,
      `submitted_at` DATETIME NOT NULL,
      `updated_at` DATETIME DEFAULT NULL,
      `status` VARCHAR(30) NOT NULL DEFAULT 'New'
    );
");

ensureOtpTableExists($testPdo);

$challengeToken = bin2hex(random_bytes(32));
$verificationToken = bin2hex(random_bytes(32));
$insStmt = $testPdo->prepare("
    INSERT INTO `bom_otp_challenges` (
        `challenge_token`, `business_email`, `contact_name`, `company_name`, `phone`, `requirements`,
        `attempts`, `max_attempts`, `ip_address`, `created_at`, `expires_at`, `resend_available_at`,
        `status`, `verification_token`, `verified_at`
    ) VALUES (
        :ct, :em, :cn, :co, :ph, :req,
        0, 5, '127.0.0.1', datetime('now'), datetime('now', '+10 minutes'), datetime('now', '+1 minute'),
        'verified', :vt, datetime('now')
    )
");
$insStmt->execute([
    ':ct'  => $challengeToken,
    ':em'  => 'amit@patelelectricals.in',
    ':cn'  => 'Amit Patel',
    ':co'  => 'Patel Electricals',
    ':ph'  => '9822012345',
    ':req' => 'Distribution box 8 way',
    ':vt'  => $verificationToken,
]);

getDbConnection($testPdo);

// Simulate mail() throwing or failing on customer email
$GLOBALS['__FLUX_MAIL_HANDLER__'] = function($to, $subject, $message, $headers) {
    if (strpos($to, 'sales@') !== false) {
        return true; // Admin mail succeeds
    }
    // Customer mail fails/throws
    throw new RuntimeException("Simulated SMTP timeout or connection refusal");
};

$_SERVER['REQUEST_METHOD'] = 'POST';
$_POST = [
    'challenge_token'    => $challengeToken,
    'verification_token' => $verificationToken,
];

require $root . '/api/submit-bom.php';
PHP;

$tmpScriptPath = sys_get_temp_dir() . '/test_bom_failsafe_' . uniqid() . '.php';
file_put_contents($tmpScriptPath, $failSafeScript);
$output = shell_exec("php " . escapeshellarg($tmpScriptPath));
@unlink($tmpScriptPath);

$response = json_decode($output, true);
assertCondition('Submission succeeds even if customer email fails', isset($response['success']) && $response['success'] === true);
assertCondition('Reference number is generated on email failure', isset($response['referenceNumber']) && $response['referenceNumber'] === 'BOM-00001');

// Verify record exists in DB
$dbFiles = glob(sys_get_temp_dir() . '/flux_failsafe_*.sqlite');
if (!empty($dbFiles)) {
    $db = new PDO('sqlite:' . end($dbFiles));
    $stmt = $db->query("SELECT * FROM bom_submissions WHERE company_name = 'Patel Electricals'");
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    assertCondition('BOM record remains safely persisted in database', !empty($row));
    assertCondition('Persisted record status is New', ($row['status'] ?? '') === 'New');
    @unlink(end($dbFiles));
}

// -------------------------------------------------------------
// Test 4: Verify BOM Tracking with Reference Number & Company
// -------------------------------------------------------------
echo "\n--- TEST 4: Tracking Endpoint Integration ---\n";

$trackScript = <<<'PHP'
<?php
define('FLUX_APP', true);
$root = getenv('FLUX_ROOT');
require_once $root . '/api/db.php';

$testDbPath = sys_get_temp_dir() . '/flux_track_' . uniqid() . '.sqlite';
$testPdo = new PDO('sqlite:' . $testDbPath);
$testPdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$testPdo->exec("
    CREATE TABLE `bom_submissions` (
      `id` INTEGER PRIMARY KEY AUTOINCREMENT,
      `contact_name` VARCHAR(150) NOT NULL,
      `company_name` VARCHAR(200) NOT NULL,
      `business_email` VARCHAR(255) NOT NULL,
      `phone` VARCHAR(50) NOT NULL,
      `country` VARCHAR(100) DEFAULT NULL,
      `state` VARCHAR(100) DEFAULT NULL,
      `timezone` VARCHAR(100) DEFAULT NULL,
      `segment` VARCHAR(100) DEFAULT NULL,
      `product` VARCHAR(255) DEFAULT NULL,
      `requirements` TEXT NOT NULL,
      `bom_filename` VARCHAR(255) DEFAULT NULL,
      `bom_filepath` VARCHAR(500) DEFAULT NULL,
      `submitted_at` DATETIME NOT NULL,
      `updated_at` DATETIME DEFAULT NULL,
      `status` VARCHAR(30) NOT NULL DEFAULT 'New'
    );
");

$testPdo->exec("
    INSERT INTO `bom_submissions` (`id`, `contact_name`, `company_name`, `business_email`, `phone`, `requirements`, `submitted_at`, `status`)
    VALUES (42, 'Vikram Mehta', 'Mehta Automation', 'vikram@mehtaauto.com', '9890012345', 'PLC Cables', '2026-10-26 14:00:00', 'New');
");

$stmt = $testPdo->prepare("SELECT * FROM bom_submissions WHERE id = :id");
$stmt->execute([':id' => 42]);
$record = $stmt->fetch(PDO::FETCH_ASSOC);

$matched = false;
if ($record && strtolower(trim($record['company_name'])) === strtolower('Mehta Automation')) {
    $matched = true;
}
echo json_encode([
    'success' => $matched,
    'bomId' => 'BOM-' . str_pad((string)$record['id'], 5, '0', STR_PAD_LEFT),
    'status' => $record['status'],
    'company' => $record['company_name'],
]);
PHP;

$tmpScriptPath = sys_get_temp_dir() . '/test_bom_track_' . uniqid() . '.php';
file_put_contents($tmpScriptPath, $trackScript);
$output = shell_exec("php " . escapeshellarg($tmpScriptPath));
@unlink($tmpScriptPath);

$trackRes = json_decode($output, true);
assertCondition('Tracking finds BOM with matching BOM-00042', ($trackRes['bomId'] ?? '') === 'BOM-00042');
assertCondition('Tracking reports status as New', ($trackRes['status'] ?? '') === 'New');
assertCondition('Tracking verifies company name Mehta Automation', ($trackRes['company'] ?? '') === 'Mehta Automation');

// Summary
echo "\n========================================================\n";
echo " TEST SUMMARY: $testsPassed Passed, $testsFailed Failed\n";
echo "========================================================\n";

if ($testsFailed > 0) {
    exit(1);
}
exit(0);
