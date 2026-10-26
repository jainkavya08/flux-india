<?php
/**
 * FLUX India - Database Connection & Backend Helpers
 */

// Disable error display to visitors; log internally
ini_set('display_errors', '0');
ini_set('log_errors', '1');

if (!defined('FLUX_APP')) {
    define('FLUX_APP', true);
}

// Load configuration
$configFile = __DIR__ . '/config.php';
if (file_exists($configFile)) {
    require_once $configFile;
} else {
    // Fallback to example configuration if config.php is not yet created
    $exampleConfig = __DIR__ . '/config.example.php';
    if (file_exists($exampleConfig)) {
        require_once $exampleConfig;
    }
}

/**
 * Handle CORS safely
 */
function handleCors() {
    $origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
    
    if (!headers_sent()) {
        if (defined('ALLOWED_ORIGINS') && is_array(ALLOWED_ORIGINS)) {
            if (in_array($origin, ALLOWED_ORIGINS, true)) {
                header("Access-Control-Allow-Origin: $origin");
                header("Access-Control-Allow-Credentials: true");
            }
        }
        
        header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
        header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
    }

    // Handle preflight OPTIONS request
    if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        if (!headers_sent()) {
            http_response_code(200);
        }
        exit;
    }
}

/**
 * Send JSON response
 */
function sendJsonResponse($success, $message = '', $data = [], $statusCode = 200) {
    if (!headers_sent()) {
        http_response_code($statusCode);
        header('Content-Type: application/json; charset=utf-8');
    }
    
    $response = [
        'success' => (bool)$success,
        'message' => $message,
    ];

    if (!empty($data) || is_array($data)) {
        foreach ($data as $key => $val) {
            $response[$key] = $val;
        }
    }

    echo json_encode($response, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Safe email dispatcher that allows testing/mocking in test suites
 */
function sendMailSafely($to, $subject, $message, $headers, $additionalParams = '') {
    if (isset($GLOBALS['__FLUX_MAIL_HANDLER__']) && is_callable($GLOBALS['__FLUX_MAIL_HANDLER__'])) {
        return call_user_func($GLOBALS['__FLUX_MAIL_HANDLER__'], $to, $subject, $message, $headers, $additionalParams);
    }
    return @mail($to, $subject, $message, $headers, $additionalParams);
}

/**
 * Get client IP address reliably
 */
function getClientIp() {
    if (!empty($_SERVER['HTTP_CF_CONNECTING_IP'])) {
        return $_SERVER['HTTP_CF_CONNECTING_IP'];
    }
    if (!empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        $ips = explode(',', $_SERVER['HTTP_X_FORWARDED_FOR']);
        return trim($ips[0]);
    }
    return $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
}

/**
 * Ensure the bom_otp_challenges table exists in database
 */
function ensureOtpTableExists(PDO $pdo) {
    static $ensured = false;
    if ($ensured) {
        return;
    }
    try {
        $driver = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME);
        if ($driver === 'sqlite') {
            $pdo->exec("
                CREATE TABLE IF NOT EXISTS `bom_otp_challenges` (
                    `id` INTEGER PRIMARY KEY AUTOINCREMENT,
                    `challenge_token` VARCHAR(64) NOT NULL,
                    `business_email` VARCHAR(255) NOT NULL,
                    `contact_name` VARCHAR(150) NOT NULL,
                    `company_name` VARCHAR(200) NOT NULL,
                    `phone` VARCHAR(50) NOT NULL,
                    `requirements` TEXT NOT NULL,
                    `bom_filename` VARCHAR(255) DEFAULT NULL,
                    `bom_filepath` VARCHAR(500) DEFAULT NULL,
                    `otp_hash` VARCHAR(255) DEFAULT NULL,
                    `attempts` INTEGER NOT NULL DEFAULT 0,
                    `max_attempts` INTEGER NOT NULL DEFAULT 5,
                    `ip_address` VARCHAR(45) NOT NULL,
                    `created_at` DATETIME NOT NULL,
                    `expires_at` DATETIME NOT NULL,
                    `resend_available_at` DATETIME NOT NULL,
                    `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
                    `verification_token` VARCHAR(64) DEFAULT NULL,
                    `verified_at` DATETIME DEFAULT NULL,
                    `submission_id` INTEGER DEFAULT NULL
                );
            ");
        } else {
            $pdo->exec("
                CREATE TABLE IF NOT EXISTS `bom_otp_challenges` (
                    `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
                    `challenge_token` VARCHAR(64) NOT NULL,
                    `business_email` VARCHAR(255) NOT NULL,
                    `contact_name` VARCHAR(150) NOT NULL,
                    `company_name` VARCHAR(200) NOT NULL,
                    `phone` VARCHAR(50) NOT NULL,
                    `requirements` MEDIUMTEXT NOT NULL,
                    `bom_filename` VARCHAR(255) DEFAULT NULL,
                    `bom_filepath` VARCHAR(500) DEFAULT NULL,
                    `otp_hash` VARCHAR(255) DEFAULT NULL,
                    `attempts` INT UNSIGNED NOT NULL DEFAULT 0,
                    `max_attempts` INT UNSIGNED NOT NULL DEFAULT 5,
                    `ip_address` VARCHAR(45) NOT NULL,
                    `created_at` DATETIME NOT NULL,
                    `expires_at` DATETIME NOT NULL,
                    `resend_available_at` DATETIME NOT NULL,
                    `status` VARCHAR(20) NOT NULL DEFAULT 'pending',
                    `verification_token` VARCHAR(64) DEFAULT NULL,
                    `verified_at` DATETIME DEFAULT NULL,
                    `submission_id` INT UNSIGNED DEFAULT NULL,
                    PRIMARY KEY (`id`),
                    UNIQUE KEY `uniq_challenge_token` (`challenge_token`),
                    INDEX `idx_email_status` (`business_email`, `status`),
                    INDEX `idx_ip_created` (`ip_address`, `created_at`),
                    INDEX `idx_verification_token` (`verification_token`),
                    INDEX `idx_expires_at` (`expires_at`)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
            ");
        }
        $ensured = true;
    } catch (Exception $e) {
        error_log("[FLUX OTP Table Init Notice] " . $e->getMessage());
    }
}

/**
 * Get PDO Database Connection
 */
function getDbConnection($newPdo = null) {
    static $pdo = null;

    if ($newPdo !== null) {
        $pdo = $newPdo;
        return $pdo;
    }

    if ($pdo !== null) {
        return $pdo;
    }

    if (!defined('DB_HOST') || !defined('DB_NAME') || !defined('DB_USER') || !defined('DB_PASS')) {
        error_log("[FLUX DB Error] Database constants not defined in config.php");
        sendJsonResponse(false, 'Database configuration error. Please contact the administrator.', [], 500);
    }

    $host = DB_HOST;
    $dbname = DB_NAME;
    $user = DB_USER;
    $pass = DB_PASS;
    $port = defined('DB_PORT') ? DB_PORT : '3306';

    $dsn = "mysql:host={$host};port={$port};dbname={$dbname};charset=utf8mb4";

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
        PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci",
    ];

    try {
        $pdo = new PDO($dsn, $user, $pass, $options);
        return $pdo;
    } catch (PDOException $e) {
        // Log detailed error internally, do not show credentials or host to client
        error_log("[FLUX DB Connection Error] " . $e->getMessage());
        sendJsonResponse(false, 'Unable to connect to the database. Please verify database credentials in api/config.php.', [], 500);
    }
}

/**
 * Initialize secure session for admin
 */
function startAdminSession() {
    if (session_status() === PHP_SESSION_NONE) {
        // Resilient HTTPS detection for reverse proxies, Cloudflare, and direct SSL
        $isHttps = (isset($_SERVER['HTTPS']) && ($_SERVER['HTTPS'] === 'on' || $_SERVER['HTTPS'] == 1))
            || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https')
            || (isset($_SERVER['SERVER_PORT']) && (int)$_SERVER['SERVER_PORT'] === 443);

        session_set_cookie_params([
            'lifetime' => 86400, // 24 hours
            'path'     => '/',
            'domain'   => '',
            'secure'   => $isHttps,
            'httponly' => true,
            'samesite' => 'Lax'
        ]);
        session_start();
    }
}

/**
 * Check if the user is an authenticated admin
 */
function requireAdminAuth() {
    startAdminSession();

    if (!isset($_SESSION['admin_logged_in']) || $_SESSION['admin_logged_in'] !== true || empty($_SESSION['admin_user'])) {
        sendJsonResponse(false, 'Unauthorized. Please log in to access the admin area.', [], 401);
    }

    // Session timeout check after 24 hours of inactivity
    if (isset($_SESSION['last_activity']) && (time() - $_SESSION['last_activity'] > 86400)) {
        $_SESSION = [];
        if (ini_get("session.use_cookies")) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', [
                'expires'  => time() - 42000,
                'path'     => $params["path"],
                'domain'   => $params["domain"],
                'secure'   => $params["secure"],
                'httponly' => $params["httponly"],
                'samesite' => $params["samesite"] ?? 'Lax',
            ]);
        }
        session_destroy();
        sendJsonResponse(false, 'Session expired. Please log in again.', [], 401);
    }

    $_SESSION['last_activity'] = time();
}

/**
 * Send 6-digit OTP verification email to customer
 */
function sendBomOtpNotification($businessEmail, $contactName, $companyName, $otp) {
    $adminEmail = defined('ADMIN_EMAIL') ? ADMIN_EMAIL : 'sales@fluxindia.co.in';
    $fromEmail  = defined('FROM_EMAIL') ? FROM_EMAIL : 'noreply@fluxindia.co.in';

    $cleanCustomerEmail = str_replace(["\r", "\n", "%0a", "%0d"], '', $businessEmail);
    $cleanAdminEmail    = str_replace(["\r", "\n", "%0a", "%0d"], '', $adminEmail);
    $cleanFromEmail     = str_replace(["\r", "\n", "%0a", "%0d"], '', $fromEmail);

    if (empty($cleanCustomerEmail) || !filter_var($cleanCustomerEmail, FILTER_VALIDATE_EMAIL)) {
        return false;
    }

    $subject = "Your FLUX India Verification Code: {$otp}";
    $cleanSubject = str_replace(["\r", "\n", "%0a", "%0d"], '', $subject);

    $escContactName = htmlspecialchars($contactName, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $escCompanyName = htmlspecialchars($companyName, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $escOtp         = htmlspecialchars($otp, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

    $mimeBoundary = 'flux_otp_' . md5(uniqid((string)mt_rand(), true));

    $plainTextBody = "FLUX INDIA - EMAIL VERIFICATION CODE\n"
        . "==================================================\n\n"
        . "Dear {$contactName},\n\n"
        . "You are submitting a Bill of Materials (BOM) request for {$companyName}.\n\n"
        . "Your 6-digit verification code is:\n\n"
        . "    {$otp}\n\n"
        . "This code is valid for 10 minutes. Please enter it on the website to confirm your email address and submit your BOM for technical review.\n\n"
        . "SECURITY NOTICE:\n"
        . "Please do not share this code with anyone. FLUX India engineers will never ask for your verification code.\n\n"
        . "If you did not initiate this request, you can safely ignore this email.\n\n"
        . "Best regards,\n"
        . "FLUX India Technical Sales Desk\n"
        . "Pune, Maharashtra, India\n"
        . "https://fluxindia.co.in\n";

    $htmlBody = '<!DOCTYPE html>' . "\n"
        . '<html lang="en">' . "\n"
        . '<head>' . "\n"
        . '  <meta charset="UTF-8">' . "\n"
        . '  <meta name="viewport" content="width=device-width, initial-scale=1.0">' . "\n"
        . '  <title>Verification Code - FLUX India</title>' . "\n"
        . '</head>' . "\n"
        . '<body style="margin: 0; padding: 0; background-color: #f4f7fa; font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; -webkit-font-smoothing: antialiased;">' . "\n"
        . '  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f4f7fa; padding: 30px 15px;">' . "\n"
        . '    <tr>' . "\n"
        . '      <td align="center">' . "\n"
        . '        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2eaf4; box-shadow: 0 4px 12px rgba(13, 43, 78, 0.05);">' . "\n"
        . '          <!-- Header -->' . "\n"
        . '          <tr>' . "\n"
        . '            <td style="background-color: #0d2b4e; padding: 24px 32px; border-bottom: 3px solid #1a56b0;">' . "\n"
        . '              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">' . "\n"
        . '                <tr>' . "\n"
        . '                  <td>' . "\n"
        . '                    <div style="color: #ffffff; font-size: 20px; font-weight: 800; letter-spacing: 0.5px; line-height: 24px;">FLUX INDIA</div>' . "\n"
        . '                    <div style="color: #bcdbf7; font-size: 11px; font-weight: 500; margin-top: 3px;">Industrial Electrical &amp; Automation Components</div>' . "\n"
        . '                  </td>' . "\n"
        . '                  <td align="right" style="vertical-align: middle;">' . "\n"
        . '                    <span style="background-color: #1a56b0; color: #ffffff; padding: 4px 10px; border-radius: 20px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; display: inline-block;">' . "\n"
        . '                      Email Verification' . "\n"
        . '                    </span>' . "\n"
        . '                  </td>' . "\n"
        . '                </tr>' . "\n"
        . '              </table>' . "\n"
        . '            </td>' . "\n"
        . '          </tr>' . "\n"
        . '          <!-- Body Content -->' . "\n"
        . '          <tr>' . "\n"
        . '            <td style="padding: 32px 32px 28px 32px;">' . "\n"
        . '              <p style="margin: 0 0 14px 0; font-size: 15px; line-height: 22px; color: #0d2b4e; font-weight: 700;">' . "\n"
        . '                Dear ' . $escContactName . ',' . "\n"
        . '              </p>' . "\n"
        . '              <p style="margin: 0 0 20px 0; font-size: 13px; line-height: 20px; color: #475569;">' . "\n"
        . '                You are submitting a Bill of Materials (BOM) request for <strong>' . $escCompanyName . '</strong>. Please use the 6-digit verification code below to confirm your email address and submit your BOM for technical review:' . "\n"
        . '              </p>' . "\n"
        . '              <!-- OTP Box -->' . "\n"
        . '              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f0f7ff; border: 2px dashed #1a56b0; border-radius: 8px; margin-bottom: 22px;">' . "\n"
        . '                <tr>' . "\n"
        . '                  <td style="padding: 22px; text-align: center;">' . "\n"
        . '                    <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 1px; margin-bottom: 6px;">' . "\n"
        . '                      Your 6-Digit Verification Code' . "\n"
        . '                    </div>' . "\n"
        . '                    <div style="font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #1a56b0; font-family: monospace, Courier, sans-serif;">' . "\n"
        . '                      ' . $escOtp . "\n"
        . '                    </div>' . "\n"
        . '                    <div style="font-size: 11px; color: #64748b; margin-top: 8px;">' . "\n"
        . '                      Valid for <strong>10 minutes</strong> &bull; Single-use code' . "\n"
        . '                    </div>' . "\n"
        . '                  </td>' . "\n"
        . '                </tr>' . "\n"
        . '              </table>' . "\n"
        . '              <!-- Notice -->' . "\n"
        . '              <div style="background-color: #f8fafc; border-left: 3px solid #1a56b0; padding: 12px 14px; border-radius: 0 6px 6px 0; margin-bottom: 20px;">' . "\n"
        . '                <div style="font-size: 12px; line-height: 18px; color: #475569;">' . "\n"
        . '                  <strong>Security Notice:</strong> Please do not share this code with anyone. FLUX India engineers will never ask for your verification code.' . "\n"
        . '                </div>' . "\n"
        . '              </div>' . "\n"
        . '              <p style="margin: 0; font-size: 12px; line-height: 18px; color: #94a3b8;">' . "\n"
        . '                If you did not initiate this request, you can safely ignore this email.' . "\n"
        . '              </p>' . "\n"
        . '            </td>' . "\n"
        . '          </tr>' . "\n"
        . '          <!-- Footer -->' . "\n"
        . '          <tr>' . "\n"
        . '            <td style="background-color: #f8fafc; padding: 18px 32px; border-top: 1px solid #e2e8f0; text-align: center;">' . "\n"
        . '              <div style="font-size: 11px; font-weight: 700; color: #0d2b4e;">FLUX INDIA</div>' . "\n"
        . '              <div style="font-size: 10px; color: #64748b; margin-top: 2px;">' . "\n"
        . '                Industrial Electrical &amp; Automation Components • Pune, Maharashtra, India' . "\n"
        . '              </div>' . "\n"
        . '            </td>' . "\n"
        . '          </tr>' . "\n"
        . '        </table>' . "\n"
        . '      </td>' . "\n"
        . '    </tr>' . "\n"
        . '  </table>' . "\n"
        . '</body>' . "\n"
        . '</html>';

    $mimeMessage = "--{$mimeBoundary}\r\n"
        . "Content-Type: text/plain; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: 8bit\r\n\r\n"
        . $plainTextBody . "\r\n\r\n"
        . "--{$mimeBoundary}\r\n"
        . "Content-Type: text/html; charset=UTF-8\r\n"
        . "Content-Transfer-Encoding: 8bit\r\n\r\n"
        . $htmlBody . "\r\n\r\n"
        . "--{$mimeBoundary}--\r\n";

    $headers = "From: FLUX India <{$cleanFromEmail}>\r\n"
        . "Reply-To: FLUX Sales Desk <{$cleanAdminEmail}>\r\n"
        . "MIME-Version: 1.0\r\n"
        . "Content-Type: multipart/alternative; boundary=\"{$mimeBoundary}\"\r\n"
        . "X-Mailer: PHP/" . phpversion();

    return sendMailSafely($cleanCustomerEmail, $cleanSubject, $mimeMessage, $headers);
}


