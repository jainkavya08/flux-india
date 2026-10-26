<?php
/**
 * FLUX India - Verify BOM OTP Endpoint
 * Validates the 6-digit OTP, enforces max 5 attempts, and issues a short-lived single-use verification token
 */

if (!defined('FLUX_APP')) {
    define('FLUX_APP', true);
}
require_once __DIR__ . '/db.php';

handleCors();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed. Only POST requests are supported.', [], 405);
}

// Support JSON payload or standard form POST
$rawBody = file_get_contents('php://input');
$bodyData = json_decode($rawBody, true);

$challengeToken = '';
$otp = '';

if (is_array($bodyData)) {
    $challengeToken = isset($bodyData['challenge_token']) ? trim($bodyData['challenge_token']) : '';
    $otp            = isset($bodyData['otp']) ? trim($bodyData['otp']) : '';
} else {
    $challengeToken = isset($_POST['challenge_token']) ? trim($_POST['challenge_token']) : '';
    $otp            = isset($_POST['otp']) ? trim($_POST['otp']) : '';
}

if (empty($challengeToken)) {
    sendJsonResponse(false, 'Challenge token is required.', [], 400);
}

if (empty($otp)) {
    sendJsonResponse(false, 'Please enter the 6-digit verification code.', ['field' => 'otp'], 400);
}

// Ensure OTP is numeric and 6 digits
if (!preg_match('/^\d{6}$/', $otp)) {
    sendJsonResponse(false, 'Verification code must be exactly 6 digits.', ['field' => 'otp'], 400);
}

try {
    $pdo = getDbConnection();
    ensureOtpTableExists($pdo);

    // 1. Fetch challenge
    $stmt = $pdo->prepare("SELECT * FROM `bom_otp_challenges` WHERE `challenge_token` = :token LIMIT 1");
    $stmt->execute([':token' => $challengeToken]);
    $challenge = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$challenge) {
        sendJsonResponse(false, 'Verification session not found. Please submit the form again.', [], 404);
    }

    // 2. Check if already verified within validity window
    if ($challenge['status'] === 'verified' && !empty($challenge['verification_token'])) {
        $verifiedAge = time() - strtotime($challenge['verified_at']);
        if ($verifiedAge < 600) {
            sendJsonResponse(true, 'Email has already been verified.', [
                'challengeToken'    => $challengeToken,
                'verificationToken' => $challenge['verification_token'],
            ], 200);
        }
    }

    if ($challenge['status'] === 'used') {
        sendJsonResponse(false, 'This verification code has already been used for a submission.', [], 400);
    }

    if ($challenge['status'] === 'failed') {
        sendJsonResponse(false, 'Too many incorrect attempts on this code. Please request a new verification code.', [
            'locked' => true,
        ], 400);
    }

    if ($challenge['status'] !== 'pending') {
        sendJsonResponse(false, 'This verification session is no longer active. Please submit the form again.', [], 400);
    }

    // 3. Expiry check (10 minutes)
    if (time() > strtotime($challenge['expires_at'])) {
        $pdo->prepare("UPDATE `bom_otp_challenges` SET `status` = 'expired' WHERE `id` = :id")
            ->execute([':id' => $challenge['id']]);
        sendJsonResponse(false, 'Verification code has expired. Please request a new code.', [
            'expired' => true,
        ], 400);
    }

    // 4. Max attempts check
    $maxAttempts = (int)($challenge['max_attempts'] ?? 5);
    $currentAttempts = (int)($challenge['attempts'] ?? 0);

    if ($currentAttempts >= $maxAttempts) {
        $pdo->prepare("UPDATE `bom_otp_challenges` SET `status` = 'failed' WHERE `id` = :id")
            ->execute([':id' => $challenge['id']]);
        sendJsonResponse(false, 'Too many incorrect attempts. This verification code has been invalidated. Please request a new code.', [
            'locked' => true,
        ], 400);
    }

    // 5. Verify OTP against bcrypt hash
    if (!password_verify($otp, $challenge['otp_hash'])) {
        $newAttempts = $currentAttempts + 1;
        $remaining = $maxAttempts - $newAttempts;

        if ($remaining <= 0) {
            $pdo->prepare("UPDATE `bom_otp_challenges` SET `attempts` = :att, `status` = 'failed' WHERE `id` = :id")
                ->execute([':att' => $newAttempts, ':id' => $challenge['id']]);
            sendJsonResponse(false, 'Too many incorrect attempts. This verification code has been invalidated. Please request a new code.', [
                'locked'            => true,
                'remainingAttempts' => 0,
            ], 400);
        } else {
            $pdo->prepare("UPDATE `bom_otp_challenges` SET `attempts` = :att WHERE `id` = :id")
                ->execute([':att' => $newAttempts, ':id' => $challenge['id']]);
            sendJsonResponse(false, "Incorrect verification code. {$remaining} attempt(s) remaining.", [
                'remainingAttempts' => $remaining,
            ], 400);
        }
    }

    // 6. OTP is correct! Invalidate OTP and generate single-use verification token
    $verificationToken = bin2hex(random_bytes(32));
    $nowFormatted = date('Y-m-d H:i:s');

    $verifyStmt = $pdo->prepare("
        UPDATE `bom_otp_challenges`
        SET `status`             = 'verified',
            `verification_token` = :vtoken,
            `verified_at`        = :verified_at,
            `otp_hash`           = ''
        WHERE `id` = :id AND `status` = 'pending'
    ");
    $verifyStmt->execute([
        ':vtoken'      => $verificationToken,
        ':verified_at' => $nowFormatted,
        ':id'          => $challenge['id'],
    ]);

    sendJsonResponse(true, 'Email verified successfully.', [
        'challengeToken'    => $challengeToken,
        'verificationToken' => $verificationToken,
    ], 200);

} catch (Exception $e) {
    error_log("[FLUX Verify OTP Error] " . $e->getMessage());
    sendJsonResponse(false, 'An error occurred during verification. Please try again.', [], 500);
}
