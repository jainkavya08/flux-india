<?php
/**
 * Standalone Test Suite for BOM Status Updates & Customer Email Notifications
 * Run directly with: podman run --rm -v "$(pwd):/app:Z" -w /app php:8.2-cli php test-status-email.php
 */

define('FLUX_APP', true);

echo "======================================================================\n";
echo " FLUX INDIA - BOM STATUS UPDATE & CUSTOMER NOTIFICATIONS TEST SUITE\n";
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
$testDbPath = __DIR__ . '/.flux_status_test_' . uniqid() . '.sqlite';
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

// Inject test PDO
getDbConnection($testPdo);

// Track emails sent
$GLOBALS['sentEmails'] = [];
$GLOBALS['mailFailureMode'] = false;
$GLOBALS['__FLUX_MAIL_HANDLER__'] = function($to, $subject, $message, $headers, $extra = '') {
    if (!empty($GLOBALS['mailFailureMode'])) {
        throw new RuntimeException("Simulated mail server connection failure");
    }
    $GLOBALS['sentEmails'][] = [
        'to'      => $to,
        'subject' => $subject,
        'message' => $message,
        'headers' => $headers,
        'time'    => microtime(true),
    ];
    return true;
};

// Insert mock BOM submissions
$testPdo->exec("
    INSERT INTO `bom_submissions` (`id`, `contact_name`, `company_name`, `business_email`, `phone`, `requirements`, `submitted_at`, `status`)
    VALUES (1, 'Rajesh Kulkarni', 'Techno Switchgears Pvt Ltd', 'rajesh@technoswitchgears.com', '+91 98765 43210', 'Siemens PLC & ABB Contactors', datetime('now'), 'New');
");
$testPdo->exec("
    INSERT INTO `bom_submissions` (`id`, `contact_name`, `company_name`, `business_email`, `phone`, `requirements`, `submitted_at`, `status`)
    VALUES (2, 'Amit <script>alert(1)</script> & Sons', 'Precision & Power \"Systems\" Ltd', 'amit@powerprecision.com', '+91 99999 88888', 'Custom panels', datetime('now'), 'New');
");
$testPdo->exec("
    INSERT INTO `bom_submissions` (`id`, `contact_name`, `company_name`, `business_email`, `phone`, `requirements`, `submitted_at`, `status`)
    VALUES (3, 'Vikram Patel', 'Patel EPC Group', 'vikram@patelepc.com', '+91 91111 22222', 'Distribution box requirements', datetime('now'), 'New');
");

// Function that simulates what update-status.php does
function simulateUpdateStatus($id, $status) {
    global $testPdo;
    
    $validStatuses = [
        'New', 'Under Review', 'Clarification Required', 'Reviewed', 
        'Quotation Preparing', 'Quoted', 'Approved', 
        'Procurement', 'Ready for Dispatch', 'Dispatched', 'In Transit', 'Delivered', 'Closed'
    ];
    
    if (!$id || $id <= 0) {
        return ['success' => false, 'message' => 'Invalid submission ID.', 'code' => 400];
    }
    if (!in_array($status, $validStatuses, true)) {
        return ['success' => false, 'message' => 'Invalid status value.', 'code' => 400];
    }
    
    // 1. Fetch
    $fetchStmt = $testPdo->prepare("
        SELECT `id`, `contact_name`, `company_name`, `business_email`, `status`
        FROM `bom_submissions`
        WHERE `id` = :id
        LIMIT 1
    ");
    $fetchStmt->execute([':id' => $id]);
    $submission = $fetchStmt->fetch(PDO::FETCH_ASSOC);
    if (!$submission) {
        return ['success' => false, 'message' => 'Submission not found.', 'code' => 404];
    }
    
    $oldStatus = $submission['status'];
    if ($oldStatus === $status) {
        return [
            'success'   => true, 
            'message'   => "Status is already '{$status}'. No update required.",
            'id'        => $id,
            'status'    => $status,
            'previous'  => $oldStatus,
            'emailSent' => false,
            'unchanged' => true,
            'code'      => 200
        ];
    }
    
    // 2. Update
    $stmt = $testPdo->prepare("UPDATE `bom_submissions` SET `status` = :status WHERE `id` = :id");
    $stmt->execute([':status' => $status, ':id' => $id]);
    
    // 3. Email
    $emailSent = false;
    $emailWarning = null;
    try {
        $emailSent = sendBomStatusChangeNotification($submission, $oldStatus, $status);
        if (!$emailSent) {
            $emailWarning = 'Customer notification email could not be sent (empty or invalid email address).';
        }
    } catch (Throwable $mailEx) {
        $emailWarning = 'Customer notification email could not be delivered.';
    }
    
    $res = [
        'success'   => true,
        'message'   => "Status updated to '{$status}'.",
        'id'        => $id,
        'status'    => $status,
        'previous'  => $oldStatus,
        'emailSent' => (bool)$emailSent,
        'code'      => 200
    ];
    if ($emailWarning !== null) {
        $res['emailWarning'] = $emailWarning;
    }
    return $res;
}

try {
    // ==========================================
    // TEST 1: New -> Reviewed transition sends 1 email
    // ==========================================
    echo "--- TEST 1: Status Change from New to Reviewed Sends One Customer Email ---\n";
    $GLOBALS['sentEmails'] = [];
    $res1 = simulateUpdateStatus(1, 'Reviewed');
    assertCondition("Update status returns success=true", $res1['success'] === true);
    assertCondition("Exactly 1 customer email was dispatched", count($GLOBALS['sentEmails']) === 1);

    $email1 = $GLOBALS['sentEmails'][0];
    assertCondition("Email sent to rajesh@technoswitchgears.com", $email1['to'] === 'rajesh@technoswitchgears.com');
    assertCondition("Subject is 'Update on Your BOM Request – BOM-00001'", $email1['subject'] === 'Update on Your BOM Request – BOM-00001');
    assertCondition("Sender display name is strictly 'Flux' (never 'Flux India')", strpos($email1['headers'], 'From: Flux <') !== false && strpos($email1['headers'], 'Flux India') === false);
    assertCondition("Email includes BOM reference #BOM-00001", strpos($email1['message'], '#BOM-00001') !== false);
    assertCondition("Email includes previous status 'New'", strpos($email1['message'], 'New') !== false);
    assertCondition("Email clearly highlights new status 'Reviewed'", strpos($email1['message'], 'Reviewed') !== false);
    assertCondition("Email includes update timestamp in Indian Standard Time (IST)", strpos($email1['message'], 'IST') !== false);
    assertCondition("Email includes greeting with customer name", strpos($email1['message'], 'Rajesh Kulkarni') !== false);
    assertCondition("Email includes company name", strpos($email1['message'], 'Techno Switchgears Pvt Ltd') !== false);
    assertCondition("Email includes live tracking URL", strpos($email1['message'], 'trackBOM=BOM-00001') !== false);

    // ==========================================
    // TEST 2: Reviewed -> Quoted sends 1 email
    // ==========================================
    echo "\n--- TEST 2: Status Change to Quoted Sends One Customer Email ---\n";
    $GLOBALS['sentEmails'] = [];
    $res2 = simulateUpdateStatus(1, 'Quoted');
    assertCondition("Update status to Quoted returns success=true", $res2['success'] === true);
    assertCondition("Exactly 1 customer email was dispatched", count($GLOBALS['sentEmails']) === 1);
    assertCondition("Previous status accurately identified as 'Reviewed'", $res2['previous'] === 'Reviewed');
    assertCondition("New status updated to 'Quoted'", $res2['status'] === 'Quoted');
    assertCondition("Email body includes quotation preparation explanation", strpos($GLOBALS['sentEmails'][0]['message'], 'commercial quotation has been prepared') !== false);

    // ==========================================
    // TEST 3: Quoted -> Closed sends 1 email
    // ==========================================
    echo "\n--- TEST 3: Status Change to Closed Sends One Customer Email ---\n";
    $GLOBALS['sentEmails'] = [];
    $res3 = simulateUpdateStatus(1, 'Closed');
    assertCondition("Update status to Closed returns success=true", $res3['success'] === true);
    assertCondition("Exactly 1 customer email was dispatched", count($GLOBALS['sentEmails']) === 1);
    assertCondition("Email body includes closed explanation", strpos($GLOBALS['sentEmails'][0]['message'], 'inquiry has been marked as completed/closed') !== false);

    // ==========================================
    // TEST 4: Saving same status again does NOT send email (Duplicate prevention)
    // ==========================================
    echo "\n--- TEST 4: Saving Same Status Again Does NOT Send Email (Duplicate Prevention) ---\n";
    $GLOBALS['sentEmails'] = [];
    $res4 = simulateUpdateStatus(1, 'Closed');
    assertCondition("Saving unchanged status returns success=true", $res4['success'] === true);
    assertCondition("Response identifies unchanged=true", ($res4['unchanged'] ?? false) === true);
    assertCondition("Response reports emailSent=false", $res4['emailSent'] === false);
    assertCondition("Zero emails sent on repeated save", count($GLOBALS['sentEmails']) === 0);

    // ==========================================
    // TEST 5: Invalid status is rejected and does NOT send email
    // ==========================================
    echo "\n--- TEST 5: Invalid Status is Rejected and Does NOT Send Email ---\n";
    $GLOBALS['sentEmails'] = [];
    $res5 = simulateUpdateStatus(1, 'INVALID_UNKNOWN_STATUS');
    assertCondition("Invalid status returns success=false", $res5['success'] === false);
    assertCondition("HTTP 400 error status returned", $res5['code'] === 400);
    assertCondition("Zero emails sent on invalid status", count($GLOBALS['sentEmails']) === 0);

    // ==========================================
    // TEST 6: Non-existent ID handled gracefully
    // ==========================================
    echo "\n--- TEST 6: Non-Existent Submission ID Handled Gracefully ---\n";
    $GLOBALS['sentEmails'] = [];
    $res6 = simulateUpdateStatus(9999, 'Reviewed');
    assertCondition("Non-existent ID returns success=false", $res6['success'] === false);
    assertCondition("HTTP 404 error status returned", $res6['code'] === 404);
    assertCondition("Zero emails sent for non-existent record", count($GLOBALS['sentEmails']) === 0);

    // ==========================================
    // TEST 7: Email delivery failure does NOT undo database update
    // ==========================================
    echo "\n--- TEST 7: Email Delivery Failure Does NOT Undo Database Update ---\n";
    $GLOBALS['sentEmails'] = [];
    $GLOBALS['mailFailureMode'] = true;
    $res7 = simulateUpdateStatus(1, 'New');
    $GLOBALS['mailFailureMode'] = false;

    $dbCheckStmt = $testPdo->query("SELECT `status` FROM `bom_submissions` WHERE `id` = 1");
    $currentDbStatus = $dbCheckStmt->fetchColumn();

    assertCondition("Database update succeeds despite email transport failure", $res7['success'] === true);
    assertCondition("Admin receives diagnostic emailWarning in response", isset($res7['emailWarning']));
    assertCondition("Database status remained updated to 'New'", $currentDbStatus === 'New');

    // ==========================================
    // TEST 8: Email sent to correct customer, NOT admin email
    // ==========================================
    echo "\n--- TEST 8: Email Dispatched to Specific Customer Record, NOT Admin ---\n";
    $GLOBALS['sentEmails'] = [];
    $res8 = simulateUpdateStatus(3, 'Reviewed');
    $email8 = $GLOBALS['sentEmails'][0];
    assertCondition("Customer email dispatched to vikram@patelepc.com", $email8['to'] === 'vikram@patelepc.com');
    assertCondition("Customer email was NOT sent to admin sales desk", $email8['to'] !== 'sales@fluxindia.co.in');

    // ==========================================
    // TEST 9: HTML XSS / special characters are safely escaped
    // ==========================================
    echo "\n--- TEST 9: Security & XSS Escaping in Email Templates ---\n";
    $GLOBALS['sentEmails'] = [];
    $res9 = simulateUpdateStatus(2, 'Under Review');
    $mimeMessage = $GLOBALS['sentEmails'][0]['message'];
    // Extract HTML part from MIME
    $htmlParts = explode('Content-Type: text/html;', $mimeMessage);
    $htmlContent = isset($htmlParts[1]) ? $htmlParts[1] : '';

    assertCondition("No unescaped <script> tags in generated HTML email body", strpos($htmlContent, '<script>') === false);
    assertCondition("Script tags correctly HTML-entity escaped in HTML", strpos($htmlContent, '&lt;script&gt;alert(1)&lt;/script&gt;') !== false);
    assertCondition("Quotes and ampersands in company name properly escaped in HTML", strpos($htmlContent, '&quot;Systems&quot;') !== false && strpos($htmlContent, 'Precision &amp; Power') !== false);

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
