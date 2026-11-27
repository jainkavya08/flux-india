-- ==========================================================
-- FLUX Customer Management Migration
-- Adds `customers` table and optional `customer_id` link in `bom_submissions`
-- Safe, non-destructive migration for MySQL 5.7+ / 8.0+ / MariaDB
-- ==========================================================

SET NAMES utf8mb4;

-- 1. Create customers table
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
  `source` ENUM('BOM Submission', 'Manually Added') NOT NULL DEFAULT 'BOM Submission',
  `notes` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_email` (`business_email`),
  INDEX `idx_company` (`company_name`),
  INDEX `idx_status` (`status`),
  INDEX `idx_source` (`source`),
  INDEX `idx_created_at` (`created_at` DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Optional: Add customer_id column to bom_submissions if not exists
-- (Safe check using dynamic procedure or direct alter)
SET @dbname = DATABASE();
SET @tablename = "bom_submissions";
SET @columnname = "customer_id";
SET @preparedStatement = (SELECT IF(
  (
    SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
    WHERE
      TABLE_SCHEMA = @dbname
      AND TABLE_NAME = @tablename
      AND COLUMN_NAME = @columnname
  ) > 0,
  "SELECT 1",
  "ALTER TABLE `bom_submissions` ADD COLUMN `customer_id` INT UNSIGNED DEFAULT NULL AFTER `id`, ADD INDEX `idx_customer_id` (`customer_id`);"
));
PREPARE alterIfNotExists FROM @preparedStatement;
EXECUTE alterIfNotExists;
DEALLOCATE PREPARE alterIfNotExists;
