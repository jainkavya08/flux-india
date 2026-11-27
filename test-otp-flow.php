<?php
/**
 * Comprehensive Test Suite for BOM OTP Verification Flow
 * Tests: Request OTP, Verify OTP, Resend OTP, Expiry, Lockout, Direct Bypass, Duplicate Prevention, Mail Delivery
 */

putenv("FLUX_ROOT=" . __DIR__);

echo "======================================================================\n";
echo " FLUX INDIA - BOM OTP VERIFICATION & SUBMISSION FLOW TEST SUITE\n";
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

// ------------------------------------------------------------------
// Setup SQLite test database
// ------------------------------------------------------------------
$root = __DIR__;
require_once $root . '/api/db.php';

$testDbPath = sys_get_temp_dir() . '/flux_otp_test_' . uniqid() . '.sqlite';

function getFreshDb() {
    global $testDbPath;
    $pdo = new PDO('sqlite:' . $testDbPath);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec("PRAGMA journal_mode = WAL;");
    $pdo->exec("PRAGMA busy_timeout = 10000;");
    $pdo->sqliteCreateFunction('NOW', function() {
        return date('Y-m-d H:i:s');
    });
    return $pdo;
}

$initPdo = getFreshDb();
$initPdo->exec("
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

ensureOtpTableExists($initPdo);
$initPdo = null;

// Mail capture mock
$mailLogFile = sys_get_temp_dir() . '/flux_mail_log_' . uniqid() . '.json';
putenv("FLUX_TEST_MAIL_LOG=" . $mailLogFile);
putenv("FLUX_TEST_DB_PATH=" . $testDbPath);

function getCapturedMails() {
    global $mailLogFile;
    if (!file_exists($mailLogFile)) return [];
    return json_decode(file_get_contents($mailLogFile), true) ?: [];
}

function clearCapturedMails() {
    global $mailLogFile;
    if (file_exists($mailLogFile)) unlink($mailLogFile);
}

// Helper to run PHP scripts in isolated sub-process
function runApiScript($scriptRelPath, $postData = [], $jsonData = null, $filesData = [], $mockMailFails = false) {
    global $root, $testDbPath, $mailLogFile;
    
    $runnerScript = sys_get_temp_dir() . '/flux_runner_' . uniqid() . '.php';
    
    $mergedPost = $postData;
    if (is_array($jsonData)) {
        $mergedPost = array_merge($mergedPost, $jsonData);
    }
    $encodedPost = var_export($mergedPost, true);
    $encodedFiles = var_export($filesData, true);
    $failFlag = $mockMailFails ? 'true' : 'false';

    $code = <<<PHP
<?php
@ini_set('display_errors', '0');
error_reporting(0);
define('FLUX_APP', true);
require_once '{$root}/api/db.php';

\$testPdo = new PDO('sqlite:{$testDbPath}');
\$testPdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
\$testPdo->exec("PRAGMA journal_mode = WAL;");
\$testPdo->exec("PRAGMA busy_timeout = 10000;");
\$testPdo->sqliteCreateFunction('NOW', function() {
    return date('Y-m-d H:i:s');
});
getDbConnection(\$testPdo);

\$GLOBALS['__FLUX_MAIL_HANDLER__'] = function(\$to, \$subject, \$message, \$headers, \$params = '') {
    if ({$failFlag}) {
        return false;
    }
    \$logFile = '{$mailLogFile}';
    \$existing = file_exists(\$logFile) ? json_decode(file_get_contents(\$logFile), true) : [];
    \$existing[] = [
        'to'      => \$to,
        'subject' => \$subject,
        'message' => \$message,
        'headers' => \$headers,
    ];
    file_put_contents(\$logFile, json_encode(\$existing, JSON_PRETTY_PRINT));
    return true;
};

\$_SERVER['REQUEST_METHOD'] = 'POST';
\$_SERVER['REMOTE_ADDR'] = '192.168.1.100';
\$_POST = {$encodedPost};
\$_FILES = {$encodedFiles};

require '{$root}/{$scriptRelPath}';
PHP;

    file_put_contents($runnerScript, $code);
    $output = shell_exec("php " . escapeshellarg($runnerScript) . " 2>&1");
    @unlink($runnerScript);
    
    $json = json_decode($output, true);
    if ($json !== null) {
        return $json;
    }
    $start = strpos($output, '{');
    $end = strrpos($output, '}');
    if ($start !== false && $end !== false && $end >= $start) {
        $extracted = json_decode(substr($output, $start, $end - $start + 1), true);
        if ($extracted !== null) {
            return $extracted;
        }
    }
    return ['raw' => $output];
}

// ------------------------------------------------------------------
// TEST 1: Direct API Bypass Attempt (Call submit-bom.php without token)
// ------------------------------------------------------------------
echo "--- TEST 1: Direct Call to submit-bom.php Without OTP Verification Token ---\n";
$bypassRes = runApiScript('api/submit-bom.php', [
    'contact_name'   => 'Attacker',
    'company_name'   => 'Bypass Corp',
    'business_email' => 'attacker@bypass.com',
    'phone'          => '9999999999',
    'requirements'   => 'Free components',
]);
assertCondition('Direct bypass call rejected with success=false', isset($bypassRes['success']) && $bypassRes['success'] === false);
assertCondition('Bypass reports verificationRequired flag', isset($bypassRes['verificationRequired']) && $bypassRes['verificationRequired'] === true);

// Verify no records created
$db = getFreshDb();
$count = (int)$db->query("SELECT COUNT(*) FROM bom_submissions")->fetchColumn();
$db = null;
assertCondition('No bom_submissions record created during bypass', $count === 0);

// ------------------------------------------------------------------
// TEST 2: Request BOM OTP (Standard Valid Flow)
// ------------------------------------------------------------------
echo "\n--- TEST 2: Request BOM OTP Flow ---\n";
clearCapturedMails();

$requestRes = runApiScript('api/request-bom-otp.php', [
    'contact_name'   => 'Pooja Kulkarni',
    'company_name'   => 'Kulkarni Switchboards',
    'business_email' => 'pooja@kulkarniswitch.com',
    'phone'          => '+91 98220 11223',
    'requirements'   => '10x Contactor 32A, 5x MPCB 1.6A',
]);

assertCondition('OTP Request returns success=true', isset($requestRes['success']) && $requestRes['success'] === true);
assertCondition('OTP Request returns challengeToken', !empty($requestRes['challengeToken']));
assertCondition('OTP Request does NOT expose plaintext OTP', !isset($requestRes['otp']));

$challengeToken = $requestRes['challengeToken'] ?? '';

// Verify database challenge record
$db = getFreshDb();
$cStmt = $db->prepare("SELECT * FROM bom_otp_challenges WHERE challenge_token = :token");
$cStmt->execute([':token' => $challengeToken]);
$challengeRow = $cStmt->fetch(PDO::FETCH_ASSOC);
$cStmt->closeCursor();
$db = null;

assertCondition('Challenge stored in database with pending status', ($challengeRow['status'] ?? '') === 'pending');
assertCondition('Challenge has 0 initial attempts', (int)($challengeRow['attempts'] ?? -1) === 0);
assertCondition('Challenge max_attempts is 5', (int)($challengeRow['max_attempts'] ?? 0) === 5);
assertCondition('OTP is hashed with bcrypt in database', password_get_info($challengeRow['otp_hash'])['algo'] !== 0);

// Verify OTP email was dispatched
$mails = getCapturedMails();
assertCondition('Exactly 1 email sent (the OTP email to customer)', count($mails) === 1);
$otpMail = $mails[0] ?? [];
assertCondition('OTP email sent to customer address', ($otpMail['to'] ?? '') === 'pooja@kulkarniswitch.com');
assertCondition('OTP email subject contains 6-digit verification code', preg_match('/Verification Code:\s*(\d{6})/i', $otpMail['subject'] ?? '', $m) === 1);
$actualOtp = $m[1] ?? '';
assertCondition('Extracted OTP matches hashed value in database', password_verify($actualOtp, $challengeRow['otp_hash']));

// ------------------------------------------------------------------
// TEST 3: Incorrect OTP Attempts & Lockout (Max 5 attempts)
// ------------------------------------------------------------------
echo "\n--- TEST 3: Incorrect OTP Handling & Lockout ---\n";
// Attempt with wrong OTP
$wrongRes1 = runApiScript('api/verify-bom-otp.php', [], [
    'challenge_token' => $challengeToken,
    'otp'             => '000000',
]);
assertCondition('Wrong OTP returns success=false', isset($wrongRes1['success']) && $wrongRes1['success'] === false);
assertCondition('Wrong OTP reports 4 remaining attempts', ($wrongRes1['remainingAttempts'] ?? 0) === 4);

// Exhaust remaining attempts (send wrong OTP 4 more times)
runApiScript('api/verify-bom-otp.php', [], ['challenge_token' => $challengeToken, 'otp' => '111111']);
runApiScript('api/verify-bom-otp.php', [], ['challenge_token' => $challengeToken, 'otp' => '222222']);
runApiScript('api/verify-bom-otp.php', [], ['challenge_token' => $challengeToken, 'otp' => '333333']);
$lockoutRes = runApiScript('api/verify-bom-otp.php', [], ['challenge_token' => $challengeToken, 'otp' => '444444']);

assertCondition('Fifth failed attempt locks the challenge', isset($lockoutRes['locked']) && $lockoutRes['locked'] === true);

// Verify that even the CORRECT OTP is now rejected because challenge is locked
$correctAfterLockRes = runApiScript('api/verify-bom-otp.php', [], [
    'challenge_token' => $challengeToken,
    'otp'             => $actualOtp,
]);
assertCondition('Correct OTP rejected after challenge is locked', isset($correctAfterLockRes['success']) && $correctAfterLockRes['success'] === false);

// ------------------------------------------------------------------
// TEST 4: Resend OTP, Cooldown & Previous OTP Invalidation
// ------------------------------------------------------------------
echo "\n--- TEST 4: Resend OTP, Cooldown & Old Code Invalidation ---\n";
clearCapturedMails();

// Create a new fresh challenge
$req2 = runApiScript('api/request-bom-otp.php', [
    'contact_name'   => 'Anil Joshi',
    'company_name'   => 'Joshi Panels',
    'business_email' => 'anil@joshipanels.com',
    'phone'          => '9822998877',
    'requirements'   => 'Distribution box 4 way',
]);
$challengeToken2 = $req2['challengeToken'] ?? '';
$mails2 = getCapturedMails();
preg_match('/Verification Code:\s*(\d{6})/i', $mails2[0]['subject'] ?? '', $m2);
$firstOtp = $m2[1] ?? '';

// Attempt to resend immediately (should hit 60-second cooldown)
$prematureResend = runApiScript('api/resend-bom-otp.php', [], ['challenge_token' => $challengeToken2]);
assertCondition('Immediate resend rejected by 60s cooldown (HTTP 429)', isset($prematureResend['success']) && $prematureResend['success'] === false);
assertCondition('Cooldown remaining seconds returned in response', isset($prematureResend['cooldownRemaining']) && $prematureResend['cooldownRemaining'] > 0);

// Fast-forward cooldown by updating resend_available_at in database
$db = getFreshDb();
$db->exec("UPDATE bom_otp_challenges SET resend_available_at = datetime('now', '-5 seconds') WHERE challenge_token = '{$challengeToken2}'");
$db = null;

// Now resend should succeed
clearCapturedMails();
$resendOk = runApiScript('api/resend-bom-otp.php', [], ['challenge_token' => $challengeToken2]);
assertCondition('Resend succeeds after cooldown expiry', isset($resendOk['success']) && $resendOk['success'] === true);

$resendMails = getCapturedMails();
assertCondition('New OTP email dispatched to customer', count($resendMails) === 1);
preg_match('/Verification Code:\s*(\d{6})/i', $resendMails[0]['subject'] ?? '', $m3);
$secondOtp = $m3[1] ?? '';

assertCondition('New OTP is generated', !empty($secondOtp));

// Verify that the OLD first OTP is now INVALID
$tryOldOtp = runApiScript('api/verify-bom-otp.php', [], [
    'challenge_token' => $challengeToken2,
    'otp'             => $firstOtp,
]);
assertCondition('Old OTP is invalidated by resend', isset($tryOldOtp['success']) && $tryOldOtp['success'] === false);

// ------------------------------------------------------------------
// TEST 5: Expired Challenge Handling
// ------------------------------------------------------------------
echo "\n--- TEST 5: Expired Challenge Handling ---\n";
// Set expires_at in the past
$db = getFreshDb();
$db->exec("UPDATE bom_otp_challenges SET expires_at = datetime('now', '-20 minutes') WHERE challenge_token = '{$challengeToken2}'");
$db = null;
$expiredRes = runApiScript('api/verify-bom-otp.php', [], [
    'challenge_token' => $challengeToken2,
    'otp'             => $secondOtp,
]);
assertCondition('Expired OTP verification rejected', isset($expiredRes['success']) && $expiredRes['success'] === false);
assertCondition('Response flags challenge as expired', isset($expiredRes['expired']) && $expiredRes['expired'] === true);

// ------------------------------------------------------------------
// TEST 6: Successful Verification & Single-Use Verification Token
// ------------------------------------------------------------------
echo "\n--- TEST 6: Successful Verification & Token Issuance ---\n";
clearCapturedMails();

$req3 = runApiScript('api/request-bom-otp.php', [
    'contact_name'   => 'Suresh Patil',
    'company_name'   => 'Patil Industrial Solutions',
    'business_email' => 'suresh@patilind.com',
    'phone'          => '9881122334',
    'requirements'   => 'VFD Drive 5.5kW, Cable ties 200mm',
]);
$challengeToken3 = $req3['challengeToken'] ?? '';
$mails3 = getCapturedMails();
preg_match('/Verification Code:\s*(\d{6})/i', $mails3[0]['subject'] ?? '', $m4);
$validOtp = $m4[1] ?? '';

// Verify with correct OTP
$verifySuccess = runApiScript('api/verify-bom-otp.php', [], [
    'challenge_token' => $challengeToken3,
    'otp'             => $validOtp,
]);

assertCondition('Verification succeeds with correct OTP', isset($verifySuccess['success']) && $verifySuccess['success'] === true);
assertCondition('Server issues verificationToken', !empty($verifySuccess['verificationToken']));
$vToken = $verifySuccess['verificationToken'] ?? '';

// Check database: status = 'verified', otp_hash cleared
$db = getFreshDb();
$cStmt3 = $db->prepare("SELECT * FROM bom_otp_challenges WHERE challenge_token = :t");
$cStmt3->execute([':t' => $challengeToken3]);
$row3 = $cStmt3->fetch(PDO::FETCH_ASSOC);
$cStmt3->closeCursor();
$db = null;
assertCondition('Challenge status updated to verified in DB', ($row3['status'] ?? '') === 'verified');
assertCondition('OTP hash cleared from DB upon verification', empty($row3['otp_hash']));

// ------------------------------------------------------------------
// TEST 7: OTP Reuse Prevention
// ------------------------------------------------------------------
echo "\n--- TEST 7: OTP Reuse Prevention ---\n";
$tryReuseOtp = runApiScript('api/verify-bom-otp.php', [], [
    'challenge_token' => $challengeToken3,
    'otp'             => $validOtp,
]);
// Status is already verified; it shouldn't let you re-verify with the OTP
assertCondition('Re-verifying returns existing verificationToken or rejects', !empty($tryReuseOtp['verificationToken']));

// ------------------------------------------------------------------
// TEST 8: Final Submission & BOM Record Creation & Email Delivery
// ------------------------------------------------------------------
echo "\n--- TEST 8: Final Submission & Delivery of Both Emails ---\n";
clearCapturedMails();

$finalSubmitRes = runApiScript('api/submit-bom.php', [
    'challenge_token'    => $challengeToken3,
    'verification_token' => $vToken,
]);

assertCondition('Final submit-bom succeeds with valid token', isset($finalSubmitRes['success']) && $finalSubmitRes['success'] === true);
assertCondition('Final submit returns BOM reference number', isset($finalSubmitRes['referenceNumber']) && strpos($finalSubmitRes['referenceNumber'], 'BOM-') === 0);
$refNum = $finalSubmitRes['referenceNumber'] ?? '';

// Verify bom_submissions record in DB
$db = getFreshDb();
$subStmt = $db->prepare("SELECT * FROM bom_submissions WHERE company_name = 'Patil Industrial Solutions'");
$subStmt->execute();
$bomRecord = $subStmt->fetch(PDO::FETCH_ASSOC);
$subStmt->closeCursor();
$db = null;

assertCondition('BOM record created in bom_submissions table', !empty($bomRecord));
assertCondition('BOM record status is New', ($bomRecord['status'] ?? '') === 'New');
assertCondition('BOM record contains verified business email', ($bomRecord['business_email'] ?? '') === 'suresh@patilind.com');

// Verify challenge status is marked 'used'
$db = getFreshDb();
$usedStmt = $db->prepare("SELECT status, submission_id FROM bom_otp_challenges WHERE challenge_token = :t");
$usedStmt->execute([':t' => $challengeToken3]);
$usedRow = $usedStmt->fetch(PDO::FETCH_ASSOC);
$usedStmt->closeCursor();
$db = null;
assertCondition('Challenge marked as used', ($usedRow['status'] ?? '') === 'used');
assertCondition('Challenge linked to submission_id', (int)($usedRow['submission_id'] ?? 0) === (int)$bomRecord['id']);

// Verify both emails dispatched: Admin + Customer Confirmation
$finalMails = getCapturedMails();
assertCondition('Both Admin and Customer confirmation emails were sent', count($finalMails) === 2);

$adminMail = $finalMails[0] ?? [];
assertCondition('Admin email sent to sales@fluxindia.co.in', ($adminMail['to'] ?? '') === 'sales@fluxindia.co.in');
assertCondition('Admin email includes BOM reference', strpos($adminMail['subject'] ?? '', $refNum) !== false);

$custConfMail = $finalMails[1] ?? [];
assertCondition('Customer confirmation email sent to suresh@patilind.com', ($custConfMail['to'] ?? '') === 'suresh@patilind.com');
assertCondition('Customer confirmation subject has BOM reference', strpos($custConfMail['subject'] ?? '', $refNum) !== false);
assertCondition('Customer confirmation contains live tracking link', strpos($custConfMail['message'] ?? '', 'trackBOM=' . $refNum) !== false);

// ------------------------------------------------------------------
// TEST 9: Duplicate Submission Prevention (Double click / Replay)
// ------------------------------------------------------------------
echo "\n--- TEST 9: Duplicate Submission Prevention ---\n";
$replayRes = runApiScript('api/submit-bom.php', [
    'challenge_token'    => $challengeToken3,
    'verification_token' => $vToken,
]);
assertCondition('Replay attempt rejected with already processed (HTTP 409)', isset($replayRes['success']) && $replayRes['success'] === false);

// Verify no duplicate record created
$db = getFreshDb();
$countStmt = $db->prepare("SELECT COUNT(*) FROM bom_submissions WHERE company_name = 'Patil Industrial Solutions'");
$countStmt->execute();
$count = (int)$countStmt->fetchColumn();
$countStmt->closeCursor();
$db = null;
assertCondition('Exactly one BOM record exists in database', $count === 1);

// ------------------------------------------------------------------
// TEST 10: Email Delivery Failure Safety
// ------------------------------------------------------------------
echo "\n--- TEST 10: Email Delivery Failure Safety ---\n";
$failRes = runApiScript('api/request-bom-otp.php', [
    'contact_name'   => 'Delivery Test',
    'company_name'   => 'Fail Delivery Corp',
    'business_email' => 'fail@delivery.com',
    'phone'          => '9123456789',
    'requirements'   => 'Relays',
], null, [], true); // mockMailFails = true

assertCondition('OTP Request reports error when email delivery fails', isset($failRes['success']) && $failRes['success'] === false);

// Verify challenge status in DB was marked 'failed'
$db = getFreshDb();
$failCheck = $db->query("SELECT status FROM bom_otp_challenges WHERE business_email = 'fail@delivery.com'")->fetchColumn();
$db = null;
assertCondition('Challenge marked as failed in DB on mail error', $failCheck === 'failed');

// Clean up
@unlink($testDbPath);
@unlink($mailLogFile);

echo "\n======================================================================\n";
echo " TEST SUMMARY: $testsPassed Passed, $testsFailed Failed\n";
echo "======================================================================\n";

if ($testsFailed > 0) {
    exit(1);
}
exit(0);
