<?php
/**
 * FLUX India - Admin Dashboard Home Overview API
 * Returns comprehensive metrics for the default Home View:
 * 1. Summary Cards: Total Solutions, Total Components, BOM Received, BOM Completed / Cancelled.
 * 2. Real Country Distribution (Sales / Inquiries by Country).
 * 3. Monthly BOM Performance Breakdown for the chart (monthly received vs completed).
 * 4. Recent BOM Requests (latest 5 submissions with client, ref, status, date).
 * 5. Top Requested Solutions & Components (aggregated from submissions & catalog).
 */

define('FLUX_APP', true);
require_once __DIR__ . '/db.php';

handleCors();
requireAdminAuth();

try {
    $pdo = getDbConnection();

    // -------------------------------------------------------------
    // 1. Solution & Catalog Reference Counts
    // -------------------------------------------------------------
    // Flux website features 7 primary engineering solutions and 50+ specialized OEM components
    $catalogSolutionsCount = 7;
    $catalogComponentsCount = 58;

    // -------------------------------------------------------------
    // 2. Aggregate BOM Submission Totals & Lifecycle
    // -------------------------------------------------------------
    $statsQuery = "
        SELECT 
            COUNT(*) as total_received,
            SUM(CASE WHEN `status` = 'New' THEN 1 ELSE 0 END) as count_new,
            SUM(CASE WHEN `status` IN ('Under Review', 'Clarification Required', 'Reviewed', 'Quotation Preparing', 'Quoted', 'Approved', 'Procurement', 'Ready for Dispatch', 'Dispatched', 'In Transit') THEN 1 ELSE 0 END) as count_active,
            SUM(CASE WHEN `status` IN ('Delivered', 'Done') THEN 1 ELSE 0 END) as count_completed,
            SUM(CASE WHEN `status` IN ('Closed', 'Rejected', 'Cancelled') THEN 1 ELSE 0 END) as count_closed
        FROM `bom_submissions`
    ";
    $statsStmt = $pdo->query($statsQuery);
    $statsRow = $statsStmt->fetch(PDO::FETCH_ASSOC);

    $totalReceived  = (int)($statsRow['total_received'] ?? 0);
    $countNew        = (int)($statsRow['count_new'] ?? 0);
    $countActive     = (int)($statsRow['count_active'] ?? 0);
    $countCompleted  = (int)($statsRow['count_completed'] ?? 0);
    $countClosed     = (int)($statsRow['count_closed'] ?? 0);

    // Summary Cards Metric Structure (matching reference card pairs)
    $summary = [
        'solutions' => [
            'total'      => $catalogSolutionsCount,
            'active'     => $catalogSolutionsCount,
            'label_main' => 'Total Solutions',
            'label_sub1' => 'Active Categories',
            'label_sub2' => 'OEM Standard'
        ],
        'components' => [
            'total'      => $catalogComponentsCount,
            'available'  => $catalogComponentsCount,
            'label_main' => 'Total Components',
            'label_sub1' => 'Catalogued',
            'label_sub2' => 'Verified Specs'
        ],
        'bom_received' => [
            'total'      => $totalReceived,
            'new'        => $countNew,
            'processing' => $countActive,
            'label_main' => 'BOM Received',
            'label_sub1' => 'New / In Review',
            'label_sub2' => 'Actively Working'
        ],
        'bom_completed' => [
            'completed'  => $countCompleted,
            'closed'     => $countClosed,
            'total_done' => ($countCompleted + $countClosed),
            'label_main' => 'BOM Completed / Cancelled',
            'label_sub1' => 'Fulfilled / Done',
            'label_sub2' => 'Closed / Archive'
        ]
    ];

    // -------------------------------------------------------------
    // 3. Country-level Sourcing & Customer Distribution
    // -------------------------------------------------------------
    $countryQuery = "
        SELECT 
            COALESCE(NULLIF(TRIM(`country`), ''), 'India') as country_name,
            COUNT(*) as count
        FROM `bom_submissions`
        GROUP BY COALESCE(NULLIF(TRIM(`country`), ''), 'India')
        ORDER BY count DESC
        LIMIT 6
    ";
    $countryStmt = $pdo->query($countryQuery);
    $countryRows = $countryStmt->fetchAll(PDO::FETCH_ASSOC);

    // Standard country flags map
    $flagMap = [
        'India' => '🇮🇳',
        'United States' => '🇺🇸',
        'USA' => '🇺🇸',
        'Germany' => '🇩🇪',
        'France' => '🇫🇷',
        'Italy' => '🇮🇹',
        'United Arab Emirates' => '🇦🇪',
        'UAE' => '🇦🇪',
        'United Kingdom' => '🇬🇧',
        'UK' => '🇬🇧',
        'Singapore' => '🇸🇬',
        'Poland' => '🇵🇱',
        'Kenya' => '🇰🇪',
        'Canada' => '🇨🇦',
        'Australia' => '🇦🇺',
        'Spain' => '🇪🇸',
        'Switzerland' => '🇨🇭',
        'Austria' => '🇦🇹'
    ];

    $countryData = [];
    foreach ($countryRows as $cr) {
        $name = $cr['country_name'];
        $flag = $flagMap[$name] ?? '🌐';
        $countryData[] = [
            'name'  => $name,
            'flag'  => $flag,
            'count' => (int)$cr['count']
        ];
    }

    // Fallback if no country records exist yet
    if (empty($countryData)) {
        $countryData = [
            ['name' => 'India', 'flag' => '🇮🇳', 'count' => $totalReceived > 0 ? $totalReceived : 1]
        ];
    }

    // -------------------------------------------------------------
    // 4. Monthly Performance Overview for Bar Chart (Last 6 Months)
    // -------------------------------------------------------------
    // We generate the last 6 calendar months
    $monthlyPerformance = [];
    for ($i = 5; $i >= 0; $i--) {
        $time = strtotime("-{$i} month");
        $monthKey = date('Y-m', $time);
        $monthLabel = date('M', $time);
        $monthFull = date('M Y', $time);

        $monthSql = "
            SELECT 
                COUNT(*) as received,
                SUM(CASE WHEN `status` IN ('Delivered', 'Done', 'Closed', 'Reviewed', 'Quoted', 'Approved') THEN 1 ELSE 0 END) as completed
            FROM `bom_submissions`
            WHERE DATE_FORMAT(`submitted_at`, '%Y-%m') = :mKey
        ";
        $mStmt = $pdo->prepare($monthSql);
        $mStmt->execute([':mKey' => $monthKey]);
        $mRow = $mStmt->fetch(PDO::FETCH_ASSOC);

        $recCount  = (int)($mRow['received'] ?? 0);
        $doneCount = (int)($mRow['completed'] ?? 0);

        $monthlyPerformance[] = [
            'month'     => $monthLabel,
            'full_date' => $monthFull,
            'received'  => $recCount,
            'completed' => $doneCount
        ];
    }

    // -------------------------------------------------------------
    // 5. Recent BOM Requests (Latest 5 records)
    // -------------------------------------------------------------
    $recentSql = "
        SELECT 
            `id`,
            `contact_name`,
            `company_name`,
            `business_email`,
            `phone`,
            `country`,
            `segment`,
            `product`,
            `status`,
            `submitted_at`
        FROM `bom_submissions`
        ORDER BY `submitted_at` DESC
        LIMIT 5
    ";
    $recentStmt = $pdo->query($recentSql);
    $recentRows = $recentStmt->fetchAll(PDO::FETCH_ASSOC);

    $recentRequests = array_map(function($r) {
        return [
            'id'             => (int)$r['id'],
            'ref'            => 'BOM-' . str_pad((string)$r['id'], 5, '0', STR_PAD_LEFT),
            'contact_name'   => htmlspecialchars($r['contact_name'], ENT_QUOTES, 'UTF-8'),
            'company_name'   => htmlspecialchars($r['company_name'], ENT_QUOTES, 'UTF-8'),
            'email'          => htmlspecialchars($r['business_email'], ENT_QUOTES, 'UTF-8'),
            'country'        => !empty($r['country']) ? htmlspecialchars($r['country'], ENT_QUOTES, 'UTF-8') : 'Global',
            'segment'        => !empty($r['segment']) ? htmlspecialchars($r['segment'], ENT_QUOTES, 'UTF-8') : 'Engineering Sourcing',
            'product'        => !empty($r['product']) ? htmlspecialchars($r['product'], ENT_QUOTES, 'UTF-8') : 'Standard Procurement',
            'status'         => $r['status'],
            'formatted_date' => date('d M Y, h:i A', strtotime($r['submitted_at']))
        ];
    }, $recentRows);

    // -------------------------------------------------------------
    // 6. Top Requested Solutions & Components
    // -------------------------------------------------------------
    $topSegmentSql = "
        SELECT 
            COALESCE(NULLIF(TRIM(`segment`), ''), 'Switchboard Solutions') as segment_name,
            COUNT(*) as count
        FROM `bom_submissions`
        GROUP BY segment_name
        ORDER BY count DESC
        LIMIT 4
    ";
    $topSegmentStmt = $pdo->query($topSegmentSql);
    $topSegmentRows = $topSegmentStmt->fetchAll(PDO::FETCH_ASSOC);

    $topSolutions = [];
    foreach ($topSegmentRows as $ts) {
        $topSolutions[] = [
            'name'  => htmlspecialchars($ts['segment_name'], ENT_QUOTES, 'UTF-8'),
            'count' => (int)$ts['count']
        ];
    }

    if (empty($topSolutions)) {
        $topSolutions = [
            ['name' => 'Switchboard Solutions', 'count' => max(1, $totalReceived)],
            ['name' => 'HVAC Solutions', 'count' => 0],
            ['name' => 'Solar Solutions', 'count' => 0],
            ['name' => 'Industrial Automation', 'count' => 0]
        ];
    }

    sendJsonResponse(true, 'Dashboard metrics loaded.', [
        'summary'             => $summary,
        'country_data'        => $countryData,
        'monthly_performance' => $monthlyPerformance,
        'recent_requests'     => $recentRequests,
        'top_solutions'       => $topSolutions,
        'updated_time'        => date('h:i:s A')
    ]);

} catch (Exception $e) {
    error_log("[FLUX Admin Dashboard API Error] " . $e->getMessage());
    sendJsonResponse(false, 'Failed to fetch dashboard metrics.', [
        'error_detail' => $e->getMessage()
    ], 500);
}
