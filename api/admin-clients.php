<?php
/**
 * FLUX India - Admin Clients Management API
 * Unified customer management:
 * 1. Supports manually added clients (from `customers` table if migrated, or directly queried).
 * 2. Unifies all BOM submissions from `bom_submissions` so every customer is automatically represented.
 * 3. Gracefully works whether or not `customers` table has been migrated yet.
 * 4. Deduplicates BOM submitters by normalized email and contact name, counting and linking all associated BOMs.
 * 5. Provides full CRUD (List, Details, Create, Edit).
 */

define('FLUX_APP', true);
require_once __DIR__ . '/db.php';

handleCors();
requireAdminAuth();

$method = $_SERVER['REQUEST_METHOD'];

// Helper to check if a table exists in current database
function tableExists($pdo, $tableName) {
    try {
        $result = $pdo->query("SHOW TABLES LIKE " . $pdo->quote($tableName));
        return $result && $result->rowCount() > 0;
    } catch (Exception $e) {
        return false;
    }
}

// Map BOM submission status to Customer Lifecycle status
function mapBomStatusToClientStatus($status) {
    $st = trim((string)$status);
    if ($st === 'New') {
        return 'New';
    }
    if (in_array($st, ['Closed', 'Delivered', 'Done', 'Rejected', 'Cancelled'], true)) {
        return 'Completed';
    }
    // Under Review, Clarification Required, Reviewed, Quotation Preparing, Quoted, Approved, Procurement, Ready for Dispatch, Dispatched, In Transit
    return 'Actively Working';
}

try {
    $pdo = getDbConnection();

    // -------------------------------------------------------------------------
    // GET: List Clients OR Fetch Single Client Details
    // -------------------------------------------------------------------------
    if ($method === 'GET') {
        $clientId = isset($_GET['id']) ? trim($_GET['id']) : null;

        // 1. Single Client Detail Request
        if ($clientId !== null && $clientId !== '') {
            handleClientDetail($pdo, $clientId);
            exit;
        }

        // 2. Listing Request with Filters & Search
        $page   = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
        $limit  = isset($_GET['limit']) ? min(100, max(1, (int)$_GET['limit'])) : 15;
        $offset = ($page - 1) * $limit;

        $search = isset($_GET['search']) ? trim($_GET['search']) : '';
        $filter = isset($_GET['filter']) ? trim($_GET['filter']) : 'all'; // all, new, active, completed
        $sourceFilter = isset($_GET['source']) ? trim($_GET['source']) : ''; // all, bom, manual

        // Fetch all BOM submissions to aggregate
        $bomSql = "
            SELECT 
                `id`,
                `contact_name`,
                `company_name`,
                `business_email`,
                `phone`,
                `country`,
                `state`,
                `timezone`,
                `requirements`,
                `status`,
                `submitted_at`
            FROM `bom_submissions`
            ORDER BY `submitted_at` DESC
        ";
        $bomRows = $pdo->query($bomSql)->fetchAll();

        // Check if `customers` table exists for manual clients
        $hasCustomersTable = tableExists($pdo, 'customers');
        $manualRows = [];
        if ($hasCustomersTable) {
            $manualSql = "
                SELECT 
                    `id`,
                    `contact_name`,
                    `company_name`,
                    `business_email`,
                    `phone`,
                    `country`,
                    `state`,
                    `timezone`,
                    `status`,
                    `source`,
                    `notes`,
                    `created_at`,
                    `updated_at`
                FROM `customers`
                ORDER BY `created_at` DESC
            ";
            $manualRows = $pdo->query($manualSql)->fetchAll();
        }

        // Aggregate unified customer list
        // Key by normalized email + normalized contact name so different contacts at same company remain separate
        $unifiedClients = [];

        // 1. Process Manually Added Clients First
        foreach ($manualRows as $m) {
            $emailNorm = strtolower(trim($m['business_email'] ?? ''));
            $nameNorm  = strtolower(trim($m['contact_name'] ?? ''));
            $clientKey = !empty($emailNorm) ? "email:{$emailNorm}:{$nameNorm}" : "manual:{$m['id']}";

            $unifiedClients[$clientKey] = [
                'id'                => 'manual_' . $m['id'],
                'raw_id'            => (int)$m['id'],
                'contact_name'      => htmlspecialchars($m['contact_name'] ?? 'Not provided', ENT_QUOTES, 'UTF-8'),
                'company_name'      => htmlspecialchars($m['company_name'] ?? 'Not provided', ENT_QUOTES, 'UTF-8'),
                'business_email'    => htmlspecialchars($m['business_email'] ?? '', ENT_QUOTES, 'UTF-8'),
                'phone'             => htmlspecialchars($m['phone'] ?? '', ENT_QUOTES, 'UTF-8'),
                'country'           => !empty($m['country']) ? htmlspecialchars($m['country'], ENT_QUOTES, 'UTF-8') : 'Not provided',
                'state'             => !empty($m['state']) ? htmlspecialchars($m['state'], ENT_QUOTES, 'UTF-8') : '',
                'timezone'          => !empty($m['timezone']) ? htmlspecialchars($m['timezone'], ENT_QUOTES, 'UTF-8') : '',
                'status'            => $m['status'] ?? 'New',
                'source'            => 'Manually Added',
                'notes'             => $m['notes'] ?? '',
                'created_at'        => $m['created_at'],
                'last_active_at'    => $m['created_at'],
                'bom_count'         => 0,
                'bom_refs'          => []
            ];
        }

        // 2. Process BOM Submissions and merge or add
        foreach ($bomRows as $b) {
            $emailNorm = strtolower(trim($b['business_email'] ?? ''));
            $nameNorm  = strtolower(trim($b['contact_name'] ?? ''));
            $clientKey = !empty($emailNorm) ? "email:{$emailNorm}:{$nameNorm}" : "bom:{$b['id']}";

            $refCode = 'BOM-' . str_pad((string)$b['id'], 5, '0', STR_PAD_LEFT);
            $bomInfo = [
                'id'           => (int)$b['id'],
                'ref'          => $refCode,
                'date'         => date('d M Y, h:i A', strtotime($b['submitted_at'])),
                'status'       => $b['status'],
                'submitted_at' => $b['submitted_at']
            ];

            if (isset($unifiedClients[$clientKey])) {
                // Customer exists (manual or previous BOM submission)
                $unifiedClients[$clientKey]['bom_count']++;
                $unifiedClients[$clientKey]['bom_refs'][] = $bomInfo;

                // Update latest active date if this submission is newer
                if (strtotime($b['submitted_at']) > strtotime($unifiedClients[$clientKey]['last_active_at'])) {
                    $unifiedClients[$clientKey]['last_active_at'] = $b['submitted_at'];
                    // If source is BOM Submission, keep the most recent phone/company/country if missing
                    if ($unifiedClients[$clientKey]['source'] === 'BOM Submission') {
                        if (empty($unifiedClients[$clientKey]['phone']) && !empty($b['phone'])) {
                            $unifiedClients[$clientKey]['phone'] = htmlspecialchars($b['phone'], ENT_QUOTES, 'UTF-8');
                        }
                    }
                }
            } else {
                // New client from BOM submission
                $clientStatus = mapBomStatusToClientStatus($b['status']);
                $unifiedClients[$clientKey] = [
                    'id'                => 'bom_' . $b['id'],
                    'raw_id'            => (int)$b['id'],
                    'contact_name'      => htmlspecialchars($b['contact_name'] ?? 'Not provided', ENT_QUOTES, 'UTF-8'),
                    'company_name'      => htmlspecialchars($b['company_name'] ?? 'Not provided', ENT_QUOTES, 'UTF-8'),
                    'business_email'    => htmlspecialchars($b['business_email'] ?? '', ENT_QUOTES, 'UTF-8'),
                    'phone'             => htmlspecialchars($b['phone'] ?? '', ENT_QUOTES, 'UTF-8'),
                    'country'           => !empty($b['country']) ? htmlspecialchars($b['country'], ENT_QUOTES, 'UTF-8') : 'Not provided',
                    'state'             => !empty($b['state']) ? htmlspecialchars($b['state'], ENT_QUOTES, 'UTF-8') : '',
                    'timezone'          => !empty($b['timezone']) ? htmlspecialchars($b['timezone'], ENT_QUOTES, 'UTF-8') : '',
                    'status'            => $clientStatus,
                    'source'            => 'BOM Submission',
                    'notes'             => '',
                    'created_at'        => $b['submitted_at'],
                    'last_active_at'    => $b['submitted_at'],
                    'bom_count'         => 1,
                    'bom_refs'          => [$bomInfo]
                ];
            }
        }

        // Sort all clients by last_active_at DESC
        $allClientsList = array_values($unifiedClients);
        usort($allClientsList, function($a, $b) {
            return strtotime($b['last_active_at']) <=> strtotime($a['last_active_at']);
        });

        // 3. Apply Search Filter across name, company, email, phone
        if (!empty($search)) {
            $sLower = strtolower($search);
            $allClientsList = array_values(array_filter($allClientsList, function($c) use ($sLower) {
                return (
                    str_contains(strtolower($c['contact_name']), $sLower) ||
                    str_contains(strtolower($c['company_name']), $sLower) ||
                    str_contains(strtolower($c['business_email']), $sLower) ||
                    str_contains(strtolower($c['phone']), $sLower) ||
                    str_contains(strtolower($c['country']), $sLower)
                );
            }));
        }

        // 4. Calculate Live Counts for Tabs (from the searchable set)
        $counts = [
            'all'       => count($allClientsList),
            'new'       => 0,
            'active'    => 0,
            'completed' => 0
        ];

        foreach ($allClientsList as $c) {
            if ($c['status'] === 'New') {
                $counts['new']++;
            } elseif ($c['status'] === 'Completed') {
                $counts['completed']++;
            } else {
                $counts['active']++;
            }
        }

        // 5. Apply Status Tab Filter
        $filtered = $allClientsList;
        if ($filter === 'new') {
            $filtered = array_values(array_filter($filtered, fn($c) => $c['status'] === 'New'));
        } elseif ($filter === 'active') {
            $filtered = array_values(array_filter($filtered, fn($c) => $c['status'] === 'Actively Working'));
        } elseif ($filter === 'completed') {
            $filtered = array_values(array_filter($filtered, fn($c) => $c['status'] === 'Completed'));
        }

        // 6. Apply Source Filter if specified
        if ($sourceFilter === 'bom') {
            $filtered = array_values(array_filter($filtered, fn($c) => $c['source'] === 'BOM Submission'));
        } elseif ($sourceFilter === 'manual') {
            $filtered = array_values(array_filter($filtered, fn($c) => $c['source'] === 'Manually Added'));
        }

        // 7. Paginate Results
        $totalFiltered = count($filtered);
        $paginated = array_slice($filtered, $offset, $limit);
        $totalPages = $totalFiltered > 0 ? (int)ceil($totalFiltered / $limit) : 1;

        // Format dates nicely for display
        $paginated = array_map(function($c) {
            $c['formatted_created'] = date('d M Y', strtotime($c['created_at']));
            $c['formatted_last_active'] = date('d M Y, h:i A', strtotime($c['last_active_at']));
            return $c;
        }, $paginated);

        sendJsonResponse(true, 'Clients retrieved successfully.', [
            'counts'     => $counts,
            'pagination' => [
                'page'          => $page,
                'limit'         => $limit,
                'totalFiltered' => $totalFiltered,
                'totalPages'    => $totalPages
            ],
            'clients'    => $paginated
        ]);
        exit;
    }

    // -------------------------------------------------------------------------
    // POST: Create New Client Manually
    // -------------------------------------------------------------------------
    if ($method === 'POST') {
        $rawInput = file_get_contents('php://input');
        $data = json_decode($rawInput, true);

        if (!is_array($data)) {
            sendJsonResponse(false, 'Invalid payload format.', [], 400);
        }

        $name    = isset($data['contact_name']) ? trim($data['contact_name']) : '';
        $company = isset($data['company_name']) ? trim($data['company_name']) : '';
        $email   = isset($data['business_email']) ? trim($data['business_email']) : '';
        $phone   = isset($data['phone']) ? trim($data['phone']) : '';
        $country = isset($data['country']) ? trim($data['country']) : '';
        $state   = isset($data['state']) ? trim($data['state']) : '';
        $status  = isset($data['status']) ? trim($data['status']) : 'New';
        $notes   = isset($data['notes']) ? trim($data['notes']) : '';

        // Validation
        if (empty($name)) {
            sendJsonResponse(false, 'Contact person name is required.', [], 400);
        }
        if (empty($company)) {
            sendJsonResponse(false, 'Company name is required.', [], 400);
        }

        if (!empty($email) && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            sendJsonResponse(false, 'Please provide a valid email address.', [], 400);
        }

        $validStatuses = ['New', 'Actively Working', 'Completed'];
        if (!in_array($status, $validStatuses, true)) {
            $status = 'New';
        }

        // Ensure `customers` table exists
        ensureCustomersTableExists($pdo);

        $stmt = $pdo->prepare("
            INSERT INTO `customers` (
                `contact_name`,
                `company_name`,
                `business_email`,
                `phone`,
                `country`,
                `state`,
                `timezone`,
                `status`,
                `source`,
                `notes`,
                `created_at`
            ) VALUES (
                :name,
                :company,
                :email,
                :phone,
                :country,
                :state,
                'UTC+05:30',
                :status,
                'Manually Added',
                :notes,
                NOW()
            )
        ");

        $stmt->execute([
            ':name'    => $name,
            ':company' => $company,
            ':email'   => strtolower($email),
            ':phone'   => !empty($phone) ? $phone : null,
            ':country' => !empty($country) ? $country : 'India',
            ':state'   => !empty($state) ? $state : null,
            ':status'  => $status,
            ':notes'   => !empty($notes) ? $notes : null
        ]);

        $newId = (int)$pdo->lastInsertId();

        sendJsonResponse(true, 'Client created successfully.', [
            'id'     => 'manual_' . $newId,
            'raw_id' => $newId,
            'name'   => $name,
            'email'  => $email,
            'source' => 'Manually Added'
        ], 201);
        exit;
    }

    // -------------------------------------------------------------------------
    // PUT / PATCH: Update / Edit Client
    // -------------------------------------------------------------------------
    if ($method === 'PUT' || $method === 'PATCH') {
        $rawInput = file_get_contents('php://input');
        $data = json_decode($rawInput, true);

        if (!is_array($data) || empty($data['id'])) {
            sendJsonResponse(false, 'Invalid payload or client ID missing.', [], 400);
        }

        $idStr = trim($data['id']);
        $name    = isset($data['contact_name']) ? trim($data['contact_name']) : '';
        $company = isset($data['company_name']) ? trim($data['company_name']) : '';
        $email   = isset($data['business_email']) ? trim($data['business_email']) : '';
        $phone   = isset($data['phone']) ? trim($data['phone']) : '';
        $country = isset($data['country']) ? trim($data['country']) : '';
        $state   = isset($data['state']) ? trim($data['state']) : '';
        $status  = isset($data['status']) ? trim($data['status']) : '';
        $notes   = isset($data['notes']) ? trim($data['notes']) : '';

        if (empty($name)) {
            sendJsonResponse(false, 'Contact person name cannot be empty.', [], 400);
        }

        $validStatuses = ['New', 'Actively Working', 'Completed'];
        if (!in_array($status, $validStatuses, true)) {
            $status = 'Actively Working';
        }

        // Case 1: Editing a manually added customer
        if (str_starts_with($idStr, 'manual_')) {
            $rawId = (int)str_replace('manual_', '', $idStr);
            ensureCustomersTableExists($pdo);

            $stmt = $pdo->prepare("
                UPDATE `customers`
                SET 
                    `contact_name`   = :name,
                    `company_name`   = :company,
                    `business_email` = :email,
                    `phone`          = :phone,
                    `country`        = :country,
                    `state`          = :state,
                    `status`         = :status,
                    `notes`          = :notes
                WHERE `id` = :id
            ");

            $stmt->execute([
                ':name'    => $name,
                ':company' => $company,
                ':email'   => strtolower($email),
                ':phone'   => !empty($phone) ? $phone : null,
                ':country' => !empty($country) ? $country : null,
                ':state'   => !empty($state) ? $state : null,
                ':status'  => $status,
                ':notes'   => !empty($notes) ? $notes : null,
                ':id'      => $rawId
            ]);

            sendJsonResponse(true, 'Client details updated successfully.');
            exit;
        }

        // Case 2: Editing a BOM client
        // To preserve historical BOM submissions integrity, we update the customer profile by:
        // - Updating or inserting into `customers` table with source='BOM Submission' or updating latest BOM record
        if (str_starts_with($idStr, 'bom_')) {
            $rawBomId = (int)str_replace('bom_', '', $idStr);

            // Fetch BOM record
            $fetchStmt = $pdo->prepare("SELECT `business_email` FROM `bom_submissions` WHERE `id` = :id");
            $fetchStmt->execute([':id' => $rawBomId]);
            $bomRec = $fetchStmt->fetch();

            if ($bomRec) {
                // Update contact details on this BOM submission
                $upStmt = $pdo->prepare("
                    UPDATE `bom_submissions`
                    SET
                        `contact_name`   = :name,
                        `company_name`   = :company,
                        `phone`          = :phone,
                        `country`        = :country,
                        `state`          = :state
                    WHERE `id` = :id
                ");
                $upStmt->execute([
                    ':name'    => $name,
                    ':company' => $company,
                    ':phone'   => $phone,
                    ':country' => $country,
                    ':state'   => $state,
                    ':id'      => $rawBomId
                ]);

                // Also store notes / status override in `customers` table if present
                ensureCustomersTableExists($pdo);
                $custCheck = $pdo->prepare("SELECT `id` FROM `customers` WHERE LOWER(`business_email`) = :email LIMIT 1");
                $custCheck->execute([':email' => strtolower($bomRec['business_email'])]);
                $existingCust = $custCheck->fetch();

                if ($existingCust) {
                    $upCust = $pdo->prepare("
                        UPDATE `customers`
                        SET
                            `contact_name` = :name,
                            `company_name` = :company,
                            `phone`        = :phone,
                            `country`      = :country,
                            `state`        = :state,
                            `status`       = :status,
                            `notes`        = :notes
                        WHERE `id` = :id
                    ");
                    $upCust->execute([
                        ':name'    => $name,
                        ':company' => $company,
                        ':phone'   => $phone,
                        ':country' => $country,
                        ':state'   => $state,
                        ':status'  => $status,
                        ':notes'   => $notes,
                        ':id'      => $existingCust['id']
                    ]);
                } else {
                    $insCust = $pdo->prepare("
                        INSERT INTO `customers` (
                            `contact_name`, `company_name`, `business_email`, `phone`, `country`, `state`, `status`, `source`, `notes`, `created_at`
                        ) VALUES (
                            :name, :company, :email, :phone, :country, :state, :status, 'BOM Submission', :notes, NOW()
                        )
                    ");
                    $insCust->execute([
                        ':name'    => $name,
                        ':company' => $company,
                        ':email'   => strtolower($bomRec['business_email']),
                        ':phone'   => $phone,
                        ':country' => $country,
                        ':state'   => $state,
                        ':status'  => $status,
                        ':notes'   => $notes
                    ]);
                }
            }

            sendJsonResponse(true, 'Client profile updated successfully.');
            exit;
        }

        sendJsonResponse(false, 'Invalid client ID prefix.', [], 400);
        exit;
    }

    // -------------------------------------------------------------------------
    // DELETE: Delete Client
    // -------------------------------------------------------------------------
    if ($method === 'DELETE' || ($method === 'POST' && isset($_GET['action']) && $_GET['action'] === 'delete')) {
        $rawInput = file_get_contents('php://input');
        $data = json_decode($rawInput, true);

        $clientId = null;
        if (is_array($data) && !empty($data['id'])) {
            $clientId = trim($data['id']);
        } elseif (isset($_GET['id'])) {
            $clientId = trim($_GET['id']);
        }

        if (!$clientId) {
            sendJsonResponse(false, 'Client ID is required for deletion.', [], 400);
        }

        // Case 1: Manually added client
        if (str_starts_with($clientId, 'manual_')) {
            $rawId = (int)str_replace('manual_', '', $clientId);
            if (tableExists($pdo, 'customers')) {
                $delStmt = $pdo->prepare("DELETE FROM `customers` WHERE `id` = :id");
                $delStmt->execute([':id' => $rawId]);
            }
            sendJsonResponse(true, 'Client deleted successfully.');
            exit;
        }

        // Case 2: Client originating from BOM submissions
        if (str_starts_with($clientId, 'bom_')) {
            $rawBomId = (int)str_replace('bom_', '', $clientId);

            // Fetch email of this BOM submission
            $stmt = $pdo->prepare("SELECT `business_email` FROM `bom_submissions` WHERE `id` = :id LIMIT 1");
            $stmt->execute([':id' => $rawBomId]);
            $bomRow = $stmt->fetch();

            if ($bomRow && !empty($bomRow['business_email'])) {
                $email = strtolower($bomRow['business_email']);

                // Delete associated attachment files from disk
                $fStmt = $pdo->prepare("SELECT `bom_filepath`, `bom_filename` FROM `bom_submissions` WHERE LOWER(`business_email`) = :email");
                $fStmt->execute([':email' => $email]);
                $files = $fStmt->fetchAll();

                foreach ($files as $file) {
                    if (!empty($file['bom_filepath']) && file_exists($file['bom_filepath'])) {
                        @unlink($file['bom_filepath']);
                    } elseif (!empty($file['bom_filename'])) {
                        $p = __DIR__ . '/../uploads/bom/' . basename($file['bom_filename']);
                        if (file_exists($p)) @unlink($p);
                    }
                }

                // Delete all submissions associated with this client
                $delBomStmt = $pdo->prepare("DELETE FROM `bom_submissions` WHERE LOWER(`business_email`) = :email");
                $delBomStmt->execute([':email' => $email]);

                // Also delete from `customers` if an entry existed
                if (tableExists($pdo, 'customers')) {
                    $delCustStmt = $pdo->prepare("DELETE FROM `customers` WHERE LOWER(`business_email`) = :email");
                    $delCustStmt->execute([':email' => $email]);
                }
            } else {
                // Single ID deletion fallback
                $delSingle = $pdo->prepare("DELETE FROM `bom_submissions` WHERE `id` = :id");
                $delSingle->execute([':id' => $rawBomId]);
            }

            sendJsonResponse(true, 'Client and associated records deleted successfully.');
            exit;
        }

        sendJsonResponse(false, 'Invalid client ID prefix.', [], 400);
        exit;
    }

        sendJsonResponse(false, 'Method not allowed.', [], 405);

} catch (Exception $e) {
    error_log("[FLUX Admin Clients API Error] " . $e->getMessage());
    sendJsonResponse(false, 'Failed to process client request.', [
        'error_detail' => $e->getMessage()
    ], 500);
}

// -----------------------------------------------------------------------------
// Helper: Fetch Single Client Detail with Associated BOM Inquiries
// -----------------------------------------------------------------------------
function handleClientDetail($pdo, $clientId) {
    $client = null;
    $bomList = [];

    if (str_starts_with($clientId, 'manual_')) {
        $rawId = (int)str_replace('manual_', '', $clientId);
        $stmt = $pdo->prepare("SELECT * FROM `customers` WHERE `id` = :id LIMIT 1");
        $stmt->execute([':id' => $rawId]);
        $client = $stmt->fetch();

        if ($client) {
            $client['raw_id'] = (int)$client['id'];
            $client['id']     = 'manual_' . $client['id'];
            $client['source'] = 'Manually Added';

            // Find any BOM submissions sharing this customer's email
            if (!empty($client['business_email'])) {
                $bStmt = $pdo->prepare("
                    SELECT `id`, `submitted_at`, `status`, `bom_filename`, `requirements`
                    FROM `bom_submissions`
                    WHERE LOWER(`business_email`) = :email
                    ORDER BY `submitted_at` DESC
                ");
                $bStmt->execute([':email' => strtolower($client['business_email'])]);
                $bomList = $bStmt->fetchAll();
            }
        }
    } elseif (str_starts_with($clientId, 'bom_')) {
        $rawBomId = (int)str_replace('bom_', '', $clientId);
        $stmt = $pdo->prepare("SELECT * FROM `bom_submissions` WHERE `id` = :id LIMIT 1");
        $stmt->execute([':id' => $rawBomId]);
        $row = $stmt->fetch();

        if ($row) {
            // Check if there is an existing customer note record in `customers` table
            $notes = '';
            $overrideStatus = null;
            if (tableExists($pdo, 'customers') && !empty($row['business_email'])) {
                $cStmt = $pdo->prepare("SELECT `notes`, `status` FROM `customers` WHERE LOWER(`business_email`) = :email LIMIT 1");
                $cStmt->execute([':email' => strtolower($row['business_email'])]);
                $cRow = $cStmt->fetch();
                if ($cRow) {
                    $notes = $cRow['notes'] ?? '';
                    $overrideStatus = $cRow['status'] ?? null;
                }
            }

            $client = [
                'id'             => 'bom_' . $row['id'],
                'raw_id'         => (int)$row['id'],
                'contact_name'   => $row['contact_name'],
                'company_name'   => $row['company_name'],
                'business_email' => $row['business_email'],
                'phone'          => $row['phone'],
                'country'        => $row['country'],
                'state'          => $row['state'],
                'timezone'       => $row['timezone'],
                'status'         => $overrideStatus ?? mapBomStatusToClientStatus($row['status']),
                'source'         => 'BOM Submission',
                'notes'          => $notes,
                'created_at'     => $row['submitted_at'],
                'last_active_at' => $row['submitted_at']
            ];

            // Fetch all associated BOM submissions for this client email
            $bStmt = $pdo->prepare("
                SELECT `id`, `submitted_at`, `status`, `bom_filename`, `requirements`
                FROM `bom_submissions`
                WHERE LOWER(`business_email`) = :email
                ORDER BY `submitted_at` DESC
            ");
            $bStmt->execute([':email' => strtolower($row['business_email'])]);
            $bomList = $bStmt->fetchAll();
        }
    }

    if (!$client) {
        sendJsonResponse(false, 'Customer record not found.', [], 404);
    }

    // Format associated BOMs
    $formattedBoms = array_map(function($b) {
        return [
            'id'           => (int)$b['id'],
            'ref'          => 'BOM-' . str_pad((string)$b['id'], 5, '0', STR_PAD_LEFT),
            'status'       => $b['status'],
            'date'         => date('d M Y, h:i A', strtotime($b['submitted_at'])),
            'filename'     => $b['bom_filename'] ?? null
        ];
    }, $bomList);

    $client['associated_boms'] = $formattedBoms;
    $client['bom_count'] = count($formattedBoms);

    sendJsonResponse(true, 'Client details retrieved.', [
        'client' => $client
    ]);
}

// -----------------------------------------------------------------------------
// Helper: Auto-create `customers` table if not exists
// -----------------------------------------------------------------------------
function ensureCustomersTableExists($pdo) {
    $sql = "
        CREATE TABLE IF NOT EXISTS `customers` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `contact_name` VARCHAR(150) NOT NULL,
            `company_name` VARCHAR(200) NOT NULL,
            `business_email` VARCHAR(255) NOT NULL,
            `phone` VARCHAR(50) DEFAULT NULL,
            `country` VARCHAR(100) DEFAULT NULL,
            `state` VARCHAR(100) DEFAULT NULL,
            `timezone` VARCHAR(100) DEFAULT NULL,
            `status` ENUM('New', 'Actively Working', 'Completed') NOT NULL DEFAULT 'New',
            `source` ENUM('BOM Submission', 'Manually Added') NOT NULL DEFAULT 'Manually Added',
            `notes` TEXT DEFAULT NULL,
            `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            `updated_at` DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            INDEX `idx_email` (`business_email`),
            INDEX `idx_company` (`company_name`),
            INDEX `idx_status` (`status`),
            INDEX `idx_source` (`source`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";
    $pdo->exec($sql);
}
