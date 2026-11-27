<?php
/**
 * FLUX India - BOM OTP Request API Endpoint
 * Validates form inputs, stores pending challenge, and emails a 6-digit OTP
 */

if (!defined('FLUX_APP')) {
    define('FLUX_APP', true);
}
require_once __DIR__ . '/db.php';

// Handle CORS
handleCors();

// Only allow POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed. Only POST requests are supported.', [], 405);
}

// -------------------------------------------------------------
// 1. Extract & Sanitize Form Fields
// -------------------------------------------------------------
$contactName   = isset($_POST['contact_name']) ? trim($_POST['contact_name']) : (isset($_POST['name']) ? trim($_POST['name']) : '');
$companyName   = isset($_POST['company_name']) ? trim($_POST['company_name']) : (isset($_POST['company']) ? trim($_POST['company']) : '');
$businessEmail = isset($_POST['business_email']) ? trim($_POST['business_email']) : (isset($_POST['email']) ? trim($_POST['email']) : '');
$phone         = isset($_POST['phone']) ? trim($_POST['phone']) : '';
$country       = isset($_POST['country']) ? trim($_POST['country']) : '';
$state         = isset($_POST['state']) ? trim($_POST['state']) : '';
$timezone      = isset($_POST['timezone']) ? trim($_POST['timezone']) : '';
$segment       = isset($_POST['segment']) ? trim($_POST['segment']) : '';
$product       = isset($_POST['product']) ? trim($_POST['product']) : '';
$requirements  = isset($_POST['requirements']) ? trim($_POST['requirements']) : (isset($_POST['partNumbers']) ? trim($_POST['partNumbers']) : '');

// -------------------------------------------------------------
// 2. Validate Required Fields
// -------------------------------------------------------------
if (empty($contactName)) {
    sendJsonResponse(false, 'Contact Name is required.', ['field' => 'contact_name'], 400);
}

if (strlen($contactName) > 150) {
    sendJsonResponse(false, 'Contact Name is too long (maximum 150 characters).', ['field' => 'contact_name'], 400);
}

if (empty($companyName)) {
    sendJsonResponse(false, 'Company or Panel Shop name is required.', ['field' => 'company_name'], 400);
}

if (strlen($companyName) > 200) {
    sendJsonResponse(false, 'Company name is too long (maximum 200 characters).', ['field' => 'company_name'], 400);
}

if (empty($businessEmail)) {
    sendJsonResponse(false, 'Business Email is required.', ['field' => 'business_email'], 400);
}

if (!filter_var($businessEmail, FILTER_VALIDATE_EMAIL) || strlen($businessEmail) > 255) {
    sendJsonResponse(false, 'Please provide a valid business email address.', ['field' => 'business_email'], 400);
}

if (empty($phone)) {
    sendJsonResponse(false, 'Phone / Mobile number is required.', ['field' => 'phone'], 400);
}

if (strlen($phone) > 50) {
    sendJsonResponse(false, 'Phone number is too long (maximum 50 characters).', ['field' => 'phone'], 400);
}

// Length constraints on extended geographic and product fields
if (strlen($country) > 100) {
    sendJsonResponse(false, 'Country name is too long (maximum 100 characters).', ['field' => 'country'], 400);
}
if (strlen($state) > 100) {
    sendJsonResponse(false, 'Province / State is too long (maximum 100 characters).', ['field' => 'state'], 400);
}
if (strlen($timezone) > 100) {
    sendJsonResponse(false, 'Timezone identifier is too long (maximum 100 characters).', ['field' => 'timezone'], 400);
}
if (strlen($segment) > 100) {
    sendJsonResponse(false, 'Segment is too long (maximum 100 characters).', ['field' => 'segment'], 400);
}
if (strlen($product) > 255) {
    sendJsonResponse(false, 'Product selection is too long (maximum 255 characters).', ['field' => 'product'], 400);
}

if (empty($requirements) && !isset($_FILES['bom_file'])) {
    sendJsonResponse(false, 'Please provide component part numbers, quantities, or upload a BOM file.', ['field' => 'requirements'], 400);
}

if (strlen($requirements) > 20000) {
    sendJsonResponse(false, 'Requirements text is too long (maximum 20,000 characters).', ['field' => 'requirements'], 400);
}

// -------------------------------------------------------------
// 3. Handle File Upload (Optional BOM attachment)
// -------------------------------------------------------------
$bomOriginalFilename = null;
$bomStoredFilepath   = null;

$uploadDir = defined('UPLOAD_DIR') ? UPLOAD_DIR : dirname(__DIR__) . '/uploads/bom/';
$maxFileSize = defined('MAX_FILE_SIZE') ? MAX_FILE_SIZE : 10 * 1024 * 1024; // 10MB

if (isset($_FILES['bom_file']) && $_FILES['bom_file']['error'] !== UPLOAD_ERR_NO_FILE) {
    $fileError    = $_FILES['bom_file']['error'];
    $fileTmpName  = $_FILES['bom_file']['tmp_name'];
    $fileSize     = $_FILES['bom_file']['size'];
    $rawFilename  = $_FILES['bom_file']['name'];

    if ($fileError !== UPLOAD_ERR_OK) {
        $errorMessage = 'File upload failed.';
        switch ($fileError) {
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                $errorMessage = 'The uploaded file exceeds the 10 MB limit.';
                break;
            case UPLOAD_ERR_PARTIAL:
                $errorMessage = 'The file was only partially uploaded. Please try again.';
                break;
            default:
                $errorMessage = 'Error saving uploaded file.';
                break;
        }
        sendJsonResponse(false, $errorMessage, ['field' => 'bom_file'], 400);
    }

    if ($fileSize > $maxFileSize) {
        sendJsonResponse(false, 'File is too large. Maximum allowed size is 10 MB.', ['field' => 'bom_file'], 400);
    }

    $safeOriginalName = basename($rawFilename);
    $extension = strtolower(pathinfo($safeOriginalName, PATHINFO_EXTENSION));

    $allowedExtensions = ['pdf', 'csv', 'xls', 'xlsx', 'txt', 'jpg', 'jpeg', 'png', 'webp'];
    if (!in_array($extension, $allowedExtensions, true)) {
        sendJsonResponse(false, 'Invalid file type. Allowed formats: PDF, CSV, Excel (.xls, .xlsx), TXT, and Images (JPG, PNG).', ['field' => 'bom_file'], 400);
    }

    $dangerousExtensions = [
        'php', 'php3', 'php4', 'php5', 'phtml', 'phar', 'inc', 'exe', 'sh', 'bash',
        'js', 'html', 'htm', 'shtml', 'svg', 'zip', 'rar', 'tar', 'gz', 'cgi', 'pl', 'py'
    ];
    if (in_array($extension, $dangerousExtensions, true)) {
        sendJsonResponse(false, 'This file type is not allowed for security reasons.', ['field' => 'bom_file'], 400);
    }

    if (!is_dir($uploadDir)) {
        if (!mkdir($uploadDir, 0755, true)) {
            error_log("[FLUX Upload Error] Failed to create upload directory: {$uploadDir}");
            sendJsonResponse(false, 'Server upload folder could not be prepared.', [], 500);
        }
    }

    $htaccessPath = $uploadDir . '.htaccess';
    if (!file_exists($htaccessPath)) {
        $htaccessContent = "# Deny direct access to uploaded customer files\n"
                         . "<IfModule authz_core_module>\n    Require all denied\n</IfModule>\n"
                         . "<IfModule !authz_core_module>\n    Deny from all\n</IfModule>\n"
                         . "Options -Indexes -ExecCGI\n"
                         . "RemoveHandler .php .phtml .php3 .php4 .php5 .phar\n"
                         . "php_flag engine off\n";
        @file_put_contents($htaccessPath, $htaccessContent);
    }

    $randomHex = bin2hex(random_bytes(16));
    $storedFilename = $randomHex . '_' . time() . '.' . $extension;
    $targetFilePath = $uploadDir . $storedFilename;

    if (!move_uploaded_file($fileTmpName, $targetFilePath)) {
        error_log("[FLUX Upload Error] move_uploaded_file failed for: {$targetFilePath}");
        sendJsonResponse(false, 'Failed to store uploaded BOM file on the server.', [], 500);
    }

    $bomOriginalFilename = $safeOriginalName;
    $bomStoredFilepath   = $storedFilename;
}

// -------------------------------------------------------------
// 4. Rate Limiting & Cooldown Checks
// -------------------------------------------------------------
try {
    $pdo = getDbConnection();
    ensureOtpTableExists($pdo);
    $clientIp = getClientIp();

    // 4a. Cooldown check: Has an OTP been requested for this email in the last 60 seconds?
    $cooldownStmt = $pdo->prepare("
        SELECT `id`, `challenge_token`, `resend_available_at` 
        FROM `bom_otp_challenges`
        WHERE `business_email` = :email AND `status` = 'pending'
        ORDER BY `id` DESC LIMIT 1
    ");
    $cooldownStmt->execute([':email' => $businessEmail]);
    $activeChallenge = $cooldownStmt->fetch(PDO::FETCH_ASSOC);

    if ($activeChallenge && !empty($activeChallenge['resend_available_at'])) {
        $cooldownDiff = strtotime($activeChallenge['resend_available_at']) - time();
        if ($cooldownDiff > 0) {
            sendJsonResponse(false, "Please wait {$cooldownDiff} seconds before requesting a new verification code.", [
                'cooldownRemaining' => $cooldownDiff,
                'challengeToken'    => $activeChallenge['challenge_token'],
            ], 429);
        }
    }

    // 4b. Rate limit per email: Max 5 challenges per hour
    $oneHourAgo = date('Y-m-d H:i:s', time() - 3600);
    $emailRateStmt = $pdo->prepare("
        SELECT COUNT(*) as `req_count` 
        FROM `bom_otp_challenges`
        WHERE `business_email` = :email AND `created_at` >= :one_hour_ago
    ");
    $emailRateStmt->execute([
        ':email'        => $businessEmail,
        ':one_hour_ago' => $oneHourAgo,
    ]);
    $emailCount = (int)$emailRateStmt->fetchColumn();
    if ($emailCount >= 5) {
        sendJsonResponse(false, 'Too many verification attempts for this email address. Please try again after 1 hour.', [], 429);
    }

    // 4c. Rate limit per IP: Max 15 challenges per hour
    $ipRateStmt = $pdo->prepare("
        SELECT COUNT(*) as `req_count` 
        FROM `bom_otp_challenges`
        WHERE `ip_address` = :ip AND `created_at` >= :one_hour_ago
    ");
    $ipRateStmt->execute([
        ':ip'           => $clientIp,
        ':one_hour_ago' => $oneHourAgo,
    ]);
    $ipCount = (int)$ipRateStmt->fetchColumn();
    if ($ipCount >= 15) {
        sendJsonResponse(false, 'Too many verification requests from your network. Please try again later.', [], 429);
    }

    // -------------------------------------------------------------
    // 5. Invalidate Any Previous Pending Challenges for this Email
    // -------------------------------------------------------------
    $expireOldStmt = $pdo->prepare("
        UPDATE `bom_otp_challenges`
        SET `status` = 'expired'
        WHERE `business_email` = :email AND `status` = 'pending'
    ");
    $expireOldStmt->execute([':email' => $businessEmail]);

    // -------------------------------------------------------------
    // 6. Generate 6-Digit OTP and Secure Tokens
    // -------------------------------------------------------------
    $otp = str_pad((string)random_int(100000, 999999), 6, '0', STR_PAD_LEFT);
    $otpHash = password_hash($otp, PASSWORD_BCRYPT);
    $challengeToken = bin2hex(random_bytes(32));

    $nowTime = time();
    $createdAt = date('Y-m-d H:i:s', $nowTime);
    $expiresAt = date('Y-m-d H:i:s', $nowTime + 600);           // 10 minutes
    $resendAvailableAt = date('Y-m-d H:i:s', $nowTime + 60);     // 60 seconds cooldown

    // -------------------------------------------------------------
    // 7. Store Challenge Record
    // -------------------------------------------------------------
    $insertStmt = $pdo->prepare("
        INSERT INTO `bom_otp_challenges` (
            `challenge_token`,
            `business_email`,
            `contact_name`,
            `company_name`,
            `phone`,
            `country`,
            `state`,
            `timezone`,
            `segment`,
            `product`,
            `requirements`,
            `bom_filename`,
            `bom_filepath`,
            `otp_hash`,
            `attempts`,
            `max_attempts`,
            `ip_address`,
            `created_at`,
            `expires_at`,
            `resend_available_at`,
            `status`
        ) VALUES (
            :challenge_token,
            :business_email,
            :contact_name,
            :company_name,
            :phone,
            :country,
            :state,
            :timezone,
            :segment,
            :product,
            :requirements,
            :bom_filename,
            :bom_filepath,
            :otp_hash,
            0,
            5,
            :ip_address,
            :created_at,
            :expires_at,
            :resend_available_at,
            'pending'
        )
    ");

    $insertStmt->execute([
        ':challenge_token'    => $challengeToken,
        ':business_email'     => $businessEmail,
        ':contact_name'       => $contactName,
        ':company_name'       => $companyName,
        ':phone'              => $phone,
        ':country'            => !empty($country) ? $country : null,
        ':state'              => !empty($state) ? $state : null,
        ':timezone'           => !empty($timezone) ? $timezone : null,
        ':segment'            => !empty($segment) ? $segment : null,
        ':product'            => !empty($product) ? $product : null,
        ':requirements'       => $requirements,
        ':bom_filename'       => $bomOriginalFilename,
        ':bom_filepath'       => $bomStoredFilepath,
        ':otp_hash'           => $otpHash,
        ':ip_address'         => $clientIp,
        ':created_at'         => $createdAt,
        ':expires_at'         => $expiresAt,
        ':resend_available_at'=> $resendAvailableAt,
    ]);

    $challengeId = (int)$pdo->lastInsertId();

    // -------------------------------------------------------------
    // 8. Send Verification Code via Email
    // -------------------------------------------------------------
    $mailSent = sendBomOtpNotification($businessEmail, $contactName, $companyName, $otp);

    if (!$mailSent) {
        // If mail fails, mark challenge as failed and inform client
        $failStmt = $pdo->prepare("UPDATE `bom_otp_challenges` SET `status` = 'failed' WHERE `id` = :id");
        $failStmt->execute([':id' => $challengeId]);

        sendJsonResponse(false, 'Unable to deliver verification code to your email. Please verify your email address or retry.', [], 500);
    }

    // -------------------------------------------------------------
    // 9. Return JSON Success (never exposing OTP)
    // -------------------------------------------------------------
    sendJsonResponse(true, 'A 6-digit verification code has been sent to your business email.', [
        'challengeToken'        => $challengeToken,
        'email'                 => $businessEmail,
        'resendCooldownSeconds' => 60,
        'expiresInSeconds'      => 600,
    ], 200);

} catch (Exception $e) {
    error_log("[FLUX Request OTP Error] " . $e->getMessage());
    sendJsonResponse(false, 'An error occurred while preparing your verification code. Please retry or contact our Pune sales desk.', [], 500);
}
