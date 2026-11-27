<?php
/**
 * FLUX India - Admin Status Update Endpoint
 * Updates submission status ('New', 'Reviewed', 'Quoted', 'Closed')
 */

define('FLUX_APP', true);
require_once __DIR__ . '/db.php';

handleCors();
requireAdminAuth();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(false, 'Method not allowed. Use POST to update status.', [], 405);
}

// Support JSON body or standard form POST
$rawBody = file_get_contents('php://input');
$bodyData = json_decode($rawBody, true);

$id = null;
$status = '';

if (is_array($bodyData) && isset($bodyData['id'])) {
    $id = filter_var($bodyData['id'], FILTER_VALIDATE_INT);
    $status = isset($bodyData['status']) ? trim($bodyData['status']) : '';
} else {
    $id = isset($_POST['id']) ? filter_var($_POST['id'], FILTER_VALIDATE_INT) : null;
    $status = isset($_POST['status']) ? trim($_POST['status']) : '';
}

if (!$id || $id <= 0) {
    sendJsonResponse(false, 'Invalid submission ID.', [], 400);
}

$validStatuses = [
    'New', 'Under Review', 'Clarification Required', 'Reviewed', 
    'Quotation Preparing', 'Quoted', 'Approved', 
    'Procurement', 'Ready for Dispatch', 'Dispatched', 'In Transit', 'Delivered', 'Closed'
];
if (!in_array($status, $validStatuses, true)) {
    sendJsonResponse(false, 'Invalid status value.', [], 400);
}

try {
    $pdo = getDbConnection();

    // 1. Fetch the existing record to verify existence and check previous status
    $fetchStmt = $pdo->prepare("
        SELECT `id`, `contact_name`, `company_name`, `business_email`, `status`
        FROM `bom_submissions`
        WHERE `id` = :id
        LIMIT 1
    ");
    $fetchStmt->execute([':id' => $id]);
    $submission = $fetchStmt->fetch(PDO::FETCH_ASSOC);

    if (!$submission) {
        sendJsonResponse(false, 'Submission not found.', [], 404);
    }

    $oldStatus = $submission['status'];

    // 2. If status hasn't genuinely changed, return success without triggering updates or emails
    if ($oldStatus === $status) {
        sendJsonResponse(true, "Status is already '{$status}'. No update required.", [
            'id'           => $id,
            'status'       => $status,
            'previous'     => $oldStatus,
            'emailSent'    => false,
            'unchanged'    => true,
        ]);
    }

    // 3. Atomically update the record in the database
    $stmt = $pdo->prepare("UPDATE `bom_submissions` SET `status` = :status WHERE `id` = :id");
    $stmt->execute([
        ':status' => $status,
        ':id'     => $id,
    ]);

    // 4. Send customer email notification only after the database update succeeds
    $emailSent = false;
    $emailWarning = null;

    try {
        $emailSent = sendBomStatusChangeNotification($submission, $oldStatus, $status);
        if (!$emailSent) {
            $emailWarning = 'Customer notification email could not be sent (empty or invalid email address).';
        }
    } catch (Throwable $mailEx) {
        error_log("[FLUX Status Update Email Notice] Notification failed for BOM #{$id}: " . $mailEx->getMessage());
        $emailWarning = 'Customer notification email could not be delivered.';
    }

    $responseData = [
        'id'        => $id,
        'status'    => $status,
        'previous'  => $oldStatus,
        'emailSent' => (bool)$emailSent,
    ];
    if ($emailWarning !== null) {
        $responseData['emailWarning'] = $emailWarning;
    }

    sendJsonResponse(true, "Status updated to '{$status}'.", $responseData);

} catch (Exception $e) {
    error_log("[FLUX Status Update Error] " . $e->getMessage());
    sendJsonResponse(false, 'Failed to update submission status.', [], 500);
}
