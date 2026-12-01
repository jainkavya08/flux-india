<?php
/**
 * FLUX India - BOM Submission API Endpoint
 * Accepts POST multipart/form-data from frontend BOM Upload Form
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

// Support JSON payload or standard form POST
$rawBody = file_get_contents('php://input');
$bodyData = json_decode($rawBody, true);

$challengeToken    = '';
$verificationToken = '';

if (is_array($bodyData)) {\
    $challengeToken    = isset($bodyData['challenge_token']) ? trim($bodyData['challenge_token']) : '';
    $verificationToken = isset($bodyData['verification_token']) ? trim($bodyData['verification_token']) : '';
} else {
    $challengeToken    = isset($_POST['challenge_token']) ? trim($_POST['challenge_token']) : '';
    $verificationToken = isset($_POST['verification_token']) ? trim($_POST['verification_token']) : '';
}

// -------------------------------------------------------------
// 1. Enforce Verification Token Requirement
// -------------------------------------------------------------
if (empty($challengeToken) || empty($verificationToken)) {
    sendJsonResponse(false, 'Verification required. Please verify your email with an OTP before submitting your BOM.', [
        'verificationRequired' => true,
    ], 403);
}

try {
    $pdo = getDbConnection();
    ensureOtpTableExists($pdo);

    // -------------------------------------------------------------
    // 2. Validate Challenge & Single-Use Verification Token
    // -------------------------------------------------------------
    $stmt = $pdo->prepare("
        SELECT * FROM `bom_otp_challenges`
        WHERE `challenge_token` = :ctoken AND `verification_token` = :vtoken
        LIMIT 1
    ");
    $stmt->execute([
        ':ctoken' => $challengeToken,
        ':vtoken' => $verificationToken,
    ]);
    $challenge = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$challenge) {
        sendJsonResponse(false, 'Invalid verification token. Please verify your email again.', [], 403);
    }

    if ($challenge['status'] === 'used') {
        $existingRef = !empty($challenge['submission_id']) 
            ? 'BOM-' . str_pad((string)$challenge['submission_id'], 5, '0', STR_PAD_LEFT)
            : null;

        sendJsonResponse(false, 'This submission has already been processed.', [
            'alreadyProcessed' => true,
            'referenceNumber'  => $existingRef,
        ], 409);
    }

    if ($challenge['status'] !== 'verified') {
        sendJsonResponse(false, 'Your email has not been verified yet.', [], 403);
    }

    // Token expiry check: Must submit within 10 minutes of verification
    if (!empty($challenge['verified_at']) && (time() - strtotime($challenge['verified_at']) > 600)) {
        sendJsonResponse(false, 'Verification session has expired. Please verify your email again.', [], 403);
    }

    // -------------------------------------------------------------
    // 3. Atomically Consume Token to Prevent Race Conditions/Duplicates
    // -------------------------------------------------------------
    $consumeStmt = $pdo->prepare("
        UPDATE `bom_otp_challenges`
        SET `status` = 'used'
        WHERE `id` = :id AND `status` = 'verified'
    ");
    $consumeStmt->execute([':id' => $challenge['id']]);

    if ($consumeStmt->rowCount() === 0) {
        sendJsonResponse(false, 'This submission has already been processed.', [], 409);
    }

    // -------------------------------------------------------------
    // 4. Retrieve Verified Submission Data from Database
    // -------------------------------------------------------------
    $contactName         = $challenge['contact_name'];
    $companyName         = $challenge['company_name'];
    $businessEmail       = $challenge['business_email'];
    $phone               = $challenge['phone'];
    $country             = isset($challenge['country']) ? $challenge['country'] : null;
    $state               = isset($challenge['state']) ? $challenge['state'] : null;
    $timezone            = isset($challenge['timezone']) ? $challenge['timezone'] : null;
    $segment             = isset($challenge['segment']) ? $challenge['segment'] : null;
    $product             = isset($challenge['product']) ? $challenge['product'] : null;
    $requirements        = $challenge['requirements'];
    $bomOriginalFilename = $challenge['bom_filename'];
    $bomStoredFilepath   = $challenge['bom_filepath'];

    // -------------------------------------------------------------
    // 5. Insert Submission into MySQL bom_submissions
    // -------------------------------------------------------------
    $insertStmt = $pdo->prepare("
        INSERT INTO `bom_submissions` (
            `contact_name`,
            `company_name`,
            `business_email`,
            `phone`,
            `country`,
            `state`,
            `timezone`,
            `segment`,
            `product`,
            `requirements`,
            `bom_filename`,
            `bom_filepath`,
            `submitted_at`,
            `status`
        ) VALUES (
            :contact_name,
            :company_name,
            :business_email,
            :phone,
            :country,
            :state,
            :timezone,
            :segment,
            :product,
            :requirements,
            :bom_filename,
            :bom_filepath,
            NOW(),
            'New'
        )
    ");

    $insertStmt->execute([
        ':contact_name'   => $contactName,
        ':company_name'   => $companyName,
        ':business_email' => $businessEmail,
        ':phone'          => $phone,
        ':country'        => $country,
        ':state'          => $state,
        ':timezone'       => $timezone,
        ':segment'        => $segment,
        ':product'        => $product,
        ':requirements'   => $requirements,
        ':bom_filename'   => $bomOriginalFilename,
        ':bom_filepath'   => $bomStoredFilepath,
    ]);

    $submissionId = (int)$pdo->lastInsertId();
    $referenceCode = 'BOM-' . str_pad((string)$submissionId, 5, '0', STR_PAD_LEFT);

    // Link submission_id to challenge
    $linkStmt = $pdo->prepare("UPDATE `bom_otp_challenges` SET `submission_id` = :sub_id WHERE `id` = :id");
    $linkStmt->execute([':sub_id' => $submissionId, ':id' => $challenge['id']]);

    // -------------------------------------------------------------
    // 5. Send Admin Notification Email (Preserve existing workflow)
    // -------------------------------------------------------------
    $adminEmail = defined('ADMIN_EMAIL') ? ADMIN_EMAIL : 'sales@fluxindia.co.in';
    $fromEmail  = defined('FROM_EMAIL') ? FROM_EMAIL : 'noreply@fluxindia.co.in';

    if (!empty($adminEmail)) {
        try {
            $subject = "New BOM Request #{$referenceCode} - {$companyName}";
            
            $message = "==================================================\n";
            $message .= " FLUX - NEW BOM INTAKE SUBMISSION\n";
            $message .= " Reference: #{$referenceCode} (ID: {$submissionId})\n";
            $message .= " Date: " . date('d M Y, h:i A') . "\n";
            $message .= "==================================================\n\n";
            $message .= "CONTACT DETAILS:\n";
            $message .= "Contact Name:  {$contactName}\n";
            $message .= "Company Name:  {$companyName}\n";
            $message .= "Email:         {$businessEmail}\n";
            $message .= "Phone:         {$phone}\n";
            if (!empty($country)) {
                $locationStr = $country . (!empty($state) ? ", {$state}" : "");
                $message .= "Location:      {$locationStr}\n";
            }
            if (!empty($timezone)) {
                $message .= "Timezone:      {$timezone}\n";
            }
            if (!empty($segment)) {
                $message .= "Segment:       {$segment}\n";
            }
            if (!empty($product)) {
                $message .= "Product(s):    {$product}\n";
            }
            $message .= "\n";
            $message .= "ATTACHED BOM FILE:\n";
            $message .= ($bomOriginalFilename ? "{$bomOriginalFilename} (Uploaded to server)" : "None") . "\n\n";
            $message .= "LINE-ITEM REQUIREMENTS / PART NUMBERS:\n";
            $message .= "--------------------------------------------------\n";
            $message .= $requirements . "\n";
            $message .= "--------------------------------------------------\n\n";
            $message .= "Manage this inquiry in the Admin Panel:\n";
            $message .= "https://fluxindia.co.in/admin/\n";

            $headers = "From: Flux <{$fromEmail}>\r\n"
                     . "Reply-To: {$businessEmail}\r\n"
                     . "X-Mailer: PHP/" . phpversion();

            sendMailSafely($adminEmail, $subject, $message, $headers);
        } catch (Exception $mailEx) {
            // Log safely without failing the customer submission
            error_log("[FLUX Admin Email Notice] " . $mailEx->getMessage());
        }
    }

    // -------------------------------------------------------------
    // 6. Send Customer Confirmation Email (Fail-safe)
    // -------------------------------------------------------------
    $cleanCustomerEmail = str_replace(["\r", "\n", "%0a", "%0d"], '', $businessEmail);
    $cleanAdminEmail    = str_replace(["\r", "\n", "%0a", "%0d"], '', $adminEmail);
    $cleanFromEmail     = str_replace(["\r", "\n", "%0a", "%0d"], '', $fromEmail);

    if (!empty($cleanCustomerEmail) && filter_var($cleanCustomerEmail, FILTER_VALIDATE_EMAIL)) {
        try {
            $submissionDateTime = date('d M Y, h:i A');
            $customerSubject = "BOM Submission Received [{$referenceCode}] - Flux";
            $cleanCustomerSubject = str_replace(["\r", "\n", "%0a", "%0d"], '', $customerSubject);

            // Sanitize values for HTML output
            $escContactName = htmlspecialchars($contactName, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $escCompanyName = htmlspecialchars($companyName, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $escRefCode     = htmlspecialchars($referenceCode, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $escStatus      = 'New';
            $escFilename    = $bomOriginalFilename ? htmlspecialchars($bomOriginalFilename, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') : 'None (submitted via form requirements)';
            $escReqHtml     = nl2br(htmlspecialchars($requirements, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));

            // Live tracking link
            $trackingUrl    = 'https://fluxindia.co.in/?trackBOM=' . rawurlencode($referenceCode) . '&company=' . rawurlencode($companyName);
            $escTrackingUrl = htmlspecialchars($trackingUrl, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

            // Unique MIME boundary
            $mimeBoundary = 'flux_bom_' . md5(uniqid((string)mt_rand(), true));

            // Plain text body fallback
            $plainTextBody = "FLUX - BILL OF MATERIALS (BOM) CONFIRMATION\n"
                . "==================================================\n\n"
                . "Dear {$contactName},\n\n"
                . "Thank you for submitting your Bill of Materials to Flux. We have received your inquiry and our engineering desk has queued it for technical review.\n\n"
                . "SUBMISSION SUMMARY:\n"
                . "--------------------------------------------------\n"
                . "BOM Reference ID: {$referenceCode}\n"
                . "Company Name:     {$companyName}\n"
                . "Contact Person:   {$contactName}\n"
                . "Initial Status:   New\n"
                . "Submitted On:     {$submissionDateTime}\n"
                . "Attached BOM:     " . ($bomOriginalFilename ? $bomOriginalFilename : "None (line items provided directly)") . "\n\n"
                . "SUBMITTED REQUIREMENTS / PART NUMBERS:\n"
                . "--------------------------------------------------\n"
                . "{$requirements}\n"
                . "--------------------------------------------------\n\n"
                . "TRACK YOUR BOM STATUS:\n"
                . "You can track the live workflow progress of this BOM at any time using your Reference ID ({$referenceCode}) and Company Name ({$companyName}) on our website:\n"
                . "{$trackingUrl}\n\n"
                . "WHAT HAPPENS NEXT?\n"
                . "1. Within 4 hours: An electrical specialist verifies component compatibility and OEM stock availability.\n"
                . "2. Within 24 hours: A consolidated multi-brand quotation with line-item pricing and dispatch timelines will be delivered to {$cleanCustomerEmail}.\n\n"
                . "If you need immediate assistance or have additional drawings to share, reply directly to this email or reach our sales desk at {$cleanAdminEmail}.\n\n"
                . "Best regards,\n"
                . "Flux Technical Sales Desk\n"
                . "Pune, Maharashtra, India\n"
                . "https://fluxindia.co.in\n";

            // Rich HTML body
            $htmlBody = '<!DOCTYPE html>' . "\n"
                . '<html lang="en">' . "\n"
                . '<head>' . "\n"
                . '  <meta charset="UTF-8">' . "\n"
                . '  <meta name="viewport" content="width=device-width, initial-scale=1.0">' . "\n"
                . '  <title>BOM Submission Confirmation - Flux</title>' . "\n"
                . '</head>' . "\n"
                . '<body style="margin: 0; padding: 0; background-color: #f4f7fa; font-family: -apple-system, BlinkMacSystemFont, \'Segoe UI\', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; -webkit-font-smoothing: antialiased;">' . "\n"
                . '  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f4f7fa; padding: 30px 15px;">' . "\n"
                . '    <tr>' . "\n"
                . '      <td align="center">' . "\n"
                . '        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 620px; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2eaf4; box-shadow: 0 4px 12px rgba(13, 43, 78, 0.05);">' . "\n"
                . '          <!-- Header -->' . "\n"
                . '          <tr>' . "\n"
                . '            <td style="background-color: #0d2b4e; padding: 26px 32px; border-bottom: 3px solid #1a56b0;">' . "\n"
                . '              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">' . "\n"
                . '                <tr>' . "\n"
                . '                  <td>' . "\n"
                . '                    <div style="color: #ffffff; font-size: 22px; font-weight: 800; letter-spacing: 0.5px; line-height: 26px;">FLUX</div>' . "\n"
                . '                    <div style="color: #bcdbf7; font-size: 12px; font-weight: 500; margin-top: 4px;">Industrial Electrical &amp; Automation Components</div>' . "\n"
                . '                  </td>' . "\n"
                . '                  <td align="right" style="vertical-align: middle;">' . "\n"
                . '                    <span style="background-color: #1a56b0; color: #ffffff; padding: 5px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; display: inline-block;">' . "\n"
                . '                      BOM Received' . "\n"
                . '                    </span>' . "\n"
                . '                  </td>' . "\n"
                . '                </tr>' . "\n"
                . '              </table>' . "\n"
                . '            </td>' . "\n"
                . '          </tr>' . "\n"
                . '          <!-- Content -->' . "\n"
                . '          <tr>' . "\n"
                . '            <td style="padding: 32px 32px 24px 32px;">' . "\n"
                . '              <p style="margin: 0 0 14px 0; font-size: 16px; line-height: 24px; color: #0d2b4e; font-weight: 700;">' . "\n"
                . '                Dear ' . $escContactName . ',' . "\n"
                . '              </p>' . "\n"
                . '              <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 22px; color: #475569;">' . "\n"
                . '                Thank you for submitting your Bill of Materials (BOM) to <strong>Flux</strong>. We have successfully received your inquiry and our Pune technical engineering desk has queued it for review.' . "\n"
                . '              </p>' . "\n"
                . '              <!-- Reference Card -->' . "\n"
                . '              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fbfe; border: 1px solid #d6e8fa; border-radius: 8px; margin-bottom: 24px;">' . "\n"
                . '                <tr>' . "\n"
                . '                  <td style="padding: 16px 20px;">' . "\n"
                . '                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">' . "\n"
                . '                      <tr>' . "\n"
                . '                        <td style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 0.5px;">BOM Reference ID</td>' . "\n"
                . '                        <td align="right" style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700; letter-spacing: 0.5px;">Current Status</td>' . "\n"
                . '                      </tr>' . "\n"
                . '                      <tr>' . "\n"
                . '                        <td style="padding-top: 4px; font-size: 20px; font-weight: 800; color: #1a56b0; font-family: monospace, Courier, sans-serif;">' . "\n"
                . '                          #' . $escRefCode . "\n"
                . '                        </td>' . "\n"
                . '                        <td align="right" style="padding-top: 4px;">' . "\n"
                . '                          <span style="background-color: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; padding: 4px 10px; border-radius: 12px; font-size: 12px; font-weight: 700;">' . "\n"
                . '                            ' . $escStatus . "\n"
                . '                          </span>' . "\n"
                . '                        </td>' . "\n"
                . '                      </tr>' . "\n"
                . '                    </table>' . "\n"
                . '                  </td>' . "\n"
                . '                </tr>' . "\n"
                . '              </table>' . "\n"
                . '              <!-- Details Table -->' . "\n"
                . '              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse: collapse; margin-bottom: 24px;">' . "\n"
                . '                <tr>' . "\n"
                . '                  <td colspan="2" style="padding-bottom: 10px; font-size: 12px; font-weight: 700; color: #0d2b4e; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e2e8f0;">' . "\n"
                . '                    Submission Details' . "\n"
                . '                  </td>' . "\n"
                . '                </tr>' . "\n"
                . '                <tr>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; color: #64748b; width: 36%; border-bottom: 1px solid #f1f5f9;">Company Name:</td>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; font-weight: 600; color: #0d2b4e; border-bottom: 1px solid #f1f5f9;">' . $escCompanyName . '</td>' . "\n"
                . '                </tr>' . "\n"
                . '                <tr>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; color: #64748b; border-bottom: 1px solid #f1f5f9;">Contact Person:</td>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; color: #1e293b; border-bottom: 1px solid #f1f5f9;">' . $escContactName . '</td>' . "\n"
                . '                </tr>' . "\n"
                . (!empty($country) ? ('                <tr>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; color: #64748b; border-bottom: 1px solid #f1f5f9;">Location:</td>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; color: #1e293b; border-bottom: 1px solid #f1f5f9;">' . htmlspecialchars($country . (!empty($state) ? ", {$state}" : ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '</td>' . "\n"
                . '                </tr>' . "\n") : '')
                . (!empty($segment) ? ('                <tr>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; color: #64748b; border-bottom: 1px solid #f1f5f9;">Segment:</td>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; color: #1e293b; border-bottom: 1px solid #f1f5f9;">' . htmlspecialchars($segment, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '</td>' . "\n"
                . '                </tr>' . "\n") : '')
                . (!empty($product) ? ('                <tr>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; color: #64748b; border-bottom: 1px solid #f1f5f9;">Selected Product(s):</td>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; color: #1e293b; border-bottom: 1px solid #f1f5f9;">' . htmlspecialchars($product, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '</td>' . "\n"
                . '                </tr>' . "\n") : '')
                . '                <tr>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; color: #64748b; border-bottom: 1px solid #f1f5f9;">Submitted On:</td>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; color: #1e293b; border-bottom: 1px solid #f1f5f9;">' . $submissionDateTime . '</td>' . "\n"
                . '                </tr>' . "\n"
                . '                <tr>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; color: #64748b; border-bottom: 1px solid #f1f5f9;">Uploaded File:</td>' . "\n"
                . '                  <td style="padding: 10px 0; font-size: 13px; color: #1e293b; border-bottom: 1px solid #f1f5f9;">' . $escFilename . '</td>' . "\n"
                . '                </tr>' . "\n"
                . '              </table>' . "\n"
                . '              <!-- Requirements Box -->' . "\n"
                . '              <div style="margin-bottom: 24px;">' . "\n"
                . '                <div style="margin-bottom: 8px; font-size: 12px; font-weight: 700; color: #0d2b4e; text-transform: uppercase; letter-spacing: 0.5px;">' . "\n"
                . '                  Submitted Part Numbers &amp; Requirements' . "\n"
                . '                </div>' . "\n"
                . '                <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 14px 16px; font-size: 13px; line-height: 20px; color: #334155; word-break: break-word;">' . "\n"
                . '                  ' . $escReqHtml . "\n"
                . '                </div>' . "\n"
                . '              </div>' . "\n"
                . '              <!-- Live Tracking CTA Card -->' . "\n"
                . '              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f0f7ff; border: 1px solid #bcdbf7; border-radius: 8px; margin-bottom: 24px;">' . "\n"
                . '                <tr>' . "\n"
                . '                  <td style="padding: 20px; text-align: center;">' . "\n"
                . '                    <div style="font-size: 14px; font-weight: 700; color: #0d2b4e; margin-bottom: 6px;">' . "\n"
                . '                      Track Your BOM Status Live' . "\n"
                . '                    </div>' . "\n"
                . '                    <div style="font-size: 12px; line-height: 18px; color: #475569; margin-bottom: 14px; max-width: 480px; margin-left: auto; margin-right: auto;">' . "\n"
                . '                      You can check the live progress of your BOM request anytime using your Reference ID (<strong>#' . $escRefCode . '</strong>) and Company Name (<strong>' . $escCompanyName . '</strong>) on our website.' . "\n"
                . '                    </div>' . "\n"
                . '                    <a href="' . $escTrackingUrl . '" target="_blank" style="background-color: #1a56b0; color: #ffffff; text-decoration: none; padding: 10px 24px; font-size: 13px; font-weight: 700; border-radius: 6px; display: inline-block;">' . "\n"
                . '                      View Live Status &rarr;' . "\n"
                . '                    </a>' . "\n"
                . '                  </td>' . "\n"
                . '                </tr>' . "\n"
                . '              </table>' . "\n"
                . '              <!-- Next Steps -->' . "\n"
                . '              <div style="background-color: #f8fafc; border-left: 3px solid #1a56b0; padding: 14px 16px; border-radius: 0 6px 6px 0; margin-bottom: 24px;">' . "\n"
                . '                <div style="font-size: 13px; font-weight: 700; color: #0d2b4e; margin-bottom: 6px;">' . "\n"
                . '                  What Happens Next?' . "\n"
                . '                </div>' . "\n"
                . '                <div style="font-size: 12px; line-height: 20px; color: #475569;">' . "\n"
                . '                  &bull; <strong>Within 4 hours:</strong> An electrical engineer verifies component compatibility, alternatives &amp; OEM availability.<br>' . "\n"
                . '                  &bull; <strong>Within 24 hours:</strong> A consolidated multi-brand quotation with line-item pricing and dispatch lead times will be delivered to <strong>' . htmlspecialchars($cleanCustomerEmail, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '</strong>.' . "\n"
                . '                </div>' . "\n"
                . '              </div>' . "\n"
                . '              <p style="margin: 0; font-size: 13px; line-height: 20px; color: #64748b;">' . "\n"
                . '                Have additional drawings or urgent questions? Simply reply directly to this email or contact our Pune sales desk at <a href="mailto:' . htmlspecialchars($cleanAdminEmail, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '" style="color: #1a56b0; text-decoration: underline;">' . htmlspecialchars($cleanAdminEmail, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '</a>.' . "\n"
                . '              </p>' . "\n"
                . '            </td>' . "\n"
                . '          </tr>' . "\n"
                . '          <!-- Footer -->' . "\n"
                . '          <tr>' . "\n"
                . '            <td style="background-color: #f8fafc; padding: 22px 32px; border-top: 1px solid #e2e8f0; text-align: center;">' . "\n"
                . '              <div style="font-size: 12px; font-weight: 700; color: #0d2b4e; margin-bottom: 4px;">' . "\n"
                . '                FLUX' . "\n"
                . '              </div>' . "\n"
                . '              <div style="font-size: 11px; line-height: 16px; color: #64748b; margin-bottom: 6px;">' . "\n"
                . '                Industrial Electrical &amp; Automation Components • Pune, Maharashtra, India' . "\n"
                . '              </div>' . "\n"
                . '              <div style="font-size: 11px; color: #94a3b8;">' . "\n"
                . '                Website: <a href="https://fluxindia.co.in" style="color: #1a56b0; text-decoration: none;">fluxindia.co.in</a> &bull; Reference #' . $escRefCode . "\n"
                . '              </div>' . "\n"
                . '            </td>' . "\n"
                . '          </tr>' . "\n"
                . '        </table>' . "\n"
                . '      </td>' . "\n"
                . '    </tr>' . "\n"
                . '  </table>' . "\n"
                . '</body>' . "\n"
                . '</html>';

            // Construct multipart MIME message
            $mimeMessage = "--{$mimeBoundary}\r\n"
                . "Content-Type: text/plain; charset=UTF-8\r\n"
                . "Content-Transfer-Encoding: 8bit\r\n\r\n"
                . $plainTextBody . "\r\n\r\n"
                . "--{$mimeBoundary}\r\n"
                . "Content-Type: text/html; charset=UTF-8\r\n"
                . "Content-Transfer-Encoding: 8bit\r\n\r\n"
                . $htmlBody . "\r\n\r\n"
                . "--{$mimeBoundary}--\r\n";

            $customerHeaders = "From: Flux <{$cleanFromEmail}>\r\n"
                . "Reply-To: Flux Sales Desk <{$cleanAdminEmail}>\r\n"
                . "MIME-Version: 1.0\r\n"
                . "Content-Type: multipart/alternative; boundary=\"{$mimeBoundary}\"\r\n"
                . "X-Mailer: PHP/" . phpversion();

            sendMailSafely($cleanCustomerEmail, $cleanCustomerSubject, $mimeMessage, $customerHeaders);
        } catch (Throwable $custMailEx) {
            // Fail-safe: log customer email error without failing or deleting the BOM submission
            error_log("[FLUX Customer Email Notice] Confirmation email could not be sent for BOM Reference #{$referenceCode}: " . $custMailEx->getMessage());
        }
    }

    // -------------------------------------------------------------
    // 6. Return JSON Success Response
    // -------------------------------------------------------------
    sendJsonResponse(true, 'Your BOM has been submitted successfully. Our engineering team will review it and deliver your consolidated quotation within 24 hours.', [
        'id'              => $submissionId,
        'referenceNumber' => $referenceCode,
        'submissionId'    => $submissionId,
    ], 200);

} catch (Exception $e) {
    error_log("[FLUX BOM Submission Error] " . $e->getMessage());
    sendJsonResponse(false, 'An error occurred while saving your BOM submission. Please retry or contact our Pune sales desk directly on WhatsApp.', [], 500);
}
