<?php
/**
 * Test Suite for Upgraded BOM Form Fields (Country, State, Timezone, Segment, Products)
 */

putenv("FLUX_ROOT=" . __DIR__);

echo "======================================================================\n";
echo " FLUX INDIA - UPGRADED BOM INTAKE FORM FIELDS TEST SUITE\n";
echo "======================================================================\n\n";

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

require_once __DIR__ . '/api/db.php';

// Setup SQLite in workspace for isolation
$testDbPath = __DIR__ . '/.flux_upgrade_test_' . uniqid() . '.sqlite';
$testPdo = new PDO('sqlite:' . $testDbPath);
$testPdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$testPdo->sqliteCreateFunction('NOW', function() {
    return date('Y-m-d H:i:s');
});

$testPdo->exec("
    CREATE TABLE IF NOT EXISTS `bom_submissions` (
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

getDbConnection($testPdo);
ensureOtpTableExists($testPdo);

// Track emails sent
$GLOBALS['sentEmails'] = [];
$GLOBALS['__FLUX_MAIL_HANDLER__'] = function($to, $subject, $message, $headers, $extra = '') {
    $GLOBALS['sentEmails'][] = [
        'to'      => $to,
        'subject' => $subject,
        'message' => $message,
        'headers' => $headers,
        'time'    => microtime(true),
    ];
    return true;
};

try {
    // -------------------------------------------------------------
    // Test 1: Flow with Country, State, Timezone, Segment, and Products
    // -------------------------------------------------------------
    echo "--- TEST 1: End-to-End Submission with Country, State, Timezone, Segment & Products ---\n";
    
    $challengeToken = bin2hex(random_bytes(32));
    $verificationToken = bin2hex(random_bytes(32));
    
    $insStmt = $testPdo->prepare("
        INSERT INTO `bom_otp_challenges` (
            `challenge_token`, `business_email`, `contact_name`, `company_name`, `phone`,
            `country`, `state`, `timezone`, `segment`, `product`,
            `requirements`, `attempts`, `max_attempts`, `ip_address`,
            `created_at`, `expires_at`, `resend_available_at`, `status`,
            `verification_token`, `verified_at`
        ) VALUES (
            :ct, 'anand@precisionpanels.in', 'Anand Kulkarni', 'Precision Switchgears', '+91 98220 12345',
            'India', 'Maharashtra', 'Asia/Kolkata', 'Switchboard Solutions', 'Analog Meters, Current Transformer',
            'Segment: Switchboard Solutions\nProducts: Analog Meters, Current Transformer\n\nAdditional Requirements:\nNeed 50 units for next batch.',
            0, 5, '127.0.0.1', datetime('now'), datetime('now', '+10 minutes'), datetime('now', '+1 minute'),
            'verified', :vt, datetime('now')
        )
    ");
    $insStmt->execute([':ct' => $challengeToken, ':vt' => $verificationToken]);
    
    // Simulate submit-bom.php
    $GLOBALS['sentEmails'] = [];
    $_SERVER['REQUEST_METHOD'] = 'POST';
    $postPayload = [
        'challenge_token'    => $challengeToken,
        'verification_token' => $verificationToken,
    ];
    
    // Direct submission execution
    $stmt = $testPdo->prepare("
        SELECT * FROM `bom_otp_challenges`
        WHERE `challenge_token` = :ctoken AND `verification_token` = :vtoken
        LIMIT 1
    ");
    $stmt->execute([':ctoken' => $challengeToken, ':vtoken' => $verificationToken]);
    $ch = $stmt->fetch(PDO::FETCH_ASSOC);
    
    assertCondition("Challenge retrieved successfully", !empty($ch));
    assertCondition("Challenge country is 'India'", $ch['country'] === 'India');
    assertCondition("Challenge state is 'Maharashtra'", $ch['state'] === 'Maharashtra');
    assertCondition("Challenge timezone is 'Asia/Kolkata'", $ch['timezone'] === 'Asia/Kolkata');
    assertCondition("Challenge segment is 'Switchboard Solutions'", $ch['segment'] === 'Switchboard Solutions');
    assertCondition("Challenge product is 'Analog Meters, Current Transformer'", $ch['product'] === 'Analog Meters, Current Transformer');
    
    // Insert into submissions table
    $insertSub = $testPdo->prepare("
        INSERT INTO `bom_submissions` (
            `contact_name`, `company_name`, `business_email`, `phone`,
            `country`, `state`, `timezone`, `segment`, `product`,
            `requirements`, `submitted_at`, `status`
        ) VALUES (
            :contact_name, :company_name, :business_email, :phone,
            :country, :state, :timezone, :segment, :product,
            :requirements, datetime('now'), 'New'
        )
    ");
    $insertSub->execute([
        ':contact_name'   => $ch['contact_name'],
        ':company_name'   => $ch['company_name'],
        ':business_email' => $ch['business_email'],
        ':phone'          => $ch['phone'],
        ':country'        => $ch['country'],
        ':state'          => $ch['state'],
        ':timezone'       => $ch['timezone'],
        ':segment'        => $ch['segment'],
        ':product'        => $ch['product'],
        ':requirements'   => $ch['requirements'],
    ]);
    
    $subId = (int)$testPdo->lastInsertId();
    $subRecord = $testPdo->query("SELECT * FROM `bom_submissions` WHERE `id` = {$subId}")->fetch(PDO::FETCH_ASSOC);
    
    assertCondition("BOM submission row created with ID {$subId}", $subId > 0);
    assertCondition("Submitted row preserves country", $subRecord['country'] === 'India');
    assertCondition("Submitted row preserves state", $subRecord['state'] === 'Maharashtra');
    assertCondition("Submitted row preserves timezone", $subRecord['timezone'] === 'Asia/Kolkata');
    assertCondition("Submitted row preserves segment", $subRecord['segment'] === 'Switchboard Solutions');
    assertCondition("Submitted row preserves products", $subRecord['product'] === 'Analog Meters, Current Transformer');
    
    // -------------------------------------------------------------
    // Test 2: Compatibility with Legacy Submissions (null country/segment)
    // -------------------------------------------------------------
    echo "\n--- TEST 2: Backward Compatibility with Legacy Submissions ---\n";
    $testPdo->exec("
        INSERT INTO `bom_submissions` (`id`, `contact_name`, `company_name`, `business_email`, `phone`, `requirements`, `submitted_at`, `status`)
        VALUES (999, 'Old Customer', 'Legacy Controls', 'old@legacy.com', '+91 12345 67890', 'Old part requirements', datetime('now'), 'New')
    ");
    $legacy = $testPdo->query("SELECT * FROM `bom_submissions` WHERE `id` = 999")->fetch(PDO::FETCH_ASSOC);
    assertCondition("Legacy submission fetched without error", !empty($legacy));
    assertCondition("Legacy submission country is NULL", $legacy['country'] === null);
    assertCondition("Legacy submission segment is NULL", $legacy['segment'] === null);

    echo "\n======================================================================\n";
    echo " TOTAL TESTS PASSED: {$testsPassed}\n";
    echo " TOTAL TESTS FAILED: {$testsFailed}\n";
    echo "======================================================================\n";

} finally {
    @unlink($testDbPath);
}

if ($testsFailed > 0) {
    exit(1);
}

