<?php
/**
 * FLUX India - Resend BOM OTP Endpoint
 * Generates a fresh 6-digit OTP, invalidating the previous one, and enforces 60s cooldown
 */

if (!defined('FLUX_APP')) {
    define('FLUX_APP', true);
}
require_once __DIR__ . '/db.php';

handleCors();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed. Only POST requests are supported.', [], 405);
}

// Support JSON payload or standard POST
$rawBody = file_get_contents('php://input');
$bodyData = json_decode($rawBody, true);

$challengeToken = '';
if (is_array($bodyData) && isset($bodyData['challenge_token'])) {
    $challengeToken = trim($bodyData['challenge_token']);
} elseif (isset($_POST['challenge_token'])) {
    $challengeToken = trim($_POST['challenge_token']);
}

if (empty($challengeToken)) {
    sendJsonResponse(false, 'Challenge token is required to resend verification code.', [], 400);
}

try {
    $pdo = getDbConnection();
    ensureOtpTableExists($pdo);
    $clientIp = getClientIp();

    // 1. Fetch challenge
    $stmt = $pdo->prepare("SELECT * FROM `bom_otp_challenges` WHERE `challenge_token` = :token LIMIT 1");
    $stmt->execute([':token' => $challengeToken]);
    $challenge = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$challenge) {
        sendJsonResponse(false, 'Verification session not found. Please submit your BOM again.', [], 404);
    }

    if ($challenge['status'] === 'verified' || $challenge['status'] === 'used') {
        sendJsonResponse(false, 'This submission has already been verified.', [], 400);
    }

    if ($challenge['status'] !== 'pending') {
        sendJsonResponse(false, 'This verification session is no longer active. Please submit your BOM again.', [], 400);
    }

    // 2. Check if challenge has completely expired (10 minutes from creation)
    if (time() > strtotime($challenge['expires_at'])) {
        $pdo->prepare("UPDATE `bom_otp_challenges` SET `status` = 'expired' WHERE `id` = :id")
            ->execute([':id' => $challenge['id']]);
        sendJsonResponse(false, 'Your verification session has expired. Please submit the form again.', [], 400);
    }

    // 3. Enforce 60-second cooldown
    $cooldownRemaining = strtotime($challenge['resend_available_at']) - time();
    if ($cooldownRemaining > 0) {
        sendJsonResponse(false, "Please wait {$cooldownRemaining} seconds before requesting a new code.", [
            'cooldownRemaining' => $cooldownRemaining,
        ], 429);
    }

    // 4. Rate limit per email: Max 5 challenges/resends per hour
    $oneHourAgo = date('Y-m-d H:i:s', time() - 3600);
    $emailRateStmt = $pdo->prepare("
        SELECT COUNT(*) as `req_count` 
        FROM `bom_otp_challenges`
        WHERE `business_email` = :email AND `created_at` >= :one_hour_ago
    ");
    $emailRateStmt->execute([
        ':email'        => $challenge['business_email'],
        ':one_hour_ago' => $oneHourAgo,
    ]);
    if ((int)$emailRateStmt->fetchColumn() >= 8) {
        sendJsonResponse(false, 'Too many verification attempts for this email address. Please try again after 1 hour.', [], 429);
    }

    // 5. Invalidate previous OTP and generate a fresh one
    $newOtp = str_pad((string)random_int(100000, 999999), 6, '0', STR_PAD_LEFT);
    $newHash = password_hash($newOtp, PASSWORD_BCRYPT);

    $nowTime = time();
    $newExpiresAt = date('Y-m-d H:i:s', $nowTime + 600);           // 10 minutes fresh window
    $newResendAt  = date('Y-m-d H:i:s', $nowTime + 60);            // 60s cooldown

    $updateStmt = $pdo->prepare("
        UPDATE `bom_otp_challenges`
        SET `otp_hash`            = :otp_hash,
            `attempts`            = 0,
            `expires_at`          = :expires_at,
            `resend_available_at` = :resend_at
        WHERE `id` = :id AND `status` = 'pending'
    ");
    $updateStmt->execute([
        ':otp_hash'   => $newHash,
        ':expires_at' => $newExpiresAt,
        ':resend_at'  => $newResendAt,
        ':id'         => $challenge['id'],
    ]);

    // 6. Send the new OTP email
    $mailSent = sendBomOtpNotification(
        $challenge['business_email'],
        $challenge['contact_name'],
        $challenge['company_name'],
        $newOtp
    );

    if (!$mailSent) {
        sendJsonResponse(false, 'Unable to deliver the new verification code. Please check your email or retry.', [], 500);
    }

    sendJsonResponse(true, 'A new 6-digit verification code has been sent to your email.', [
        'resendCooldownSeconds' => 60,
        'expiresInSeconds'      => 600,
    ], 200);

} catch (Exception $e) {
    error_log("[FLUX Resend OTP Error] " . $e->getMessage());
    sendJsonResponse(false, 'An unexpected error occurred while resending the code.', [], 500);
}
