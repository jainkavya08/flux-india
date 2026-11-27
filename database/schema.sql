-- ==========================================================
-- FLUX India Database Schema
-- BOM Submissions & Admin Authentication
-- Compatible with MySQL 5.7+ / 8.0+ / MariaDB (InfinityFree)
-- ==========================================================

-- Set character set
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------------------------------------
-- Table: bom_submissions
-- Stores all customer BOM submissions and procurement inquiries
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `bom_submissions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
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
  `updated_at` DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  `status` VARCHAR(30) NOT NULL DEFAULT 'New',
  PRIMARY KEY (`id`),
  INDEX `idx_submitted_at` (`submitted_at` DESC),
  INDEX `idx_status` (`status`),
  INDEX `idx_business_email` (`business_email`),
  INDEX `idx_company_name` (`company_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- Table: admin_users
-- Stores authenticated admin credentials (bcrypt hashed)
-- ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------
-- Table: bom_otp_challenges
-- Stores pending BOM submission challenges and secure OTP verification tokens
-- ----------------------------------------------------------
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

SET FOREIGN_KEY_CHECKS = 1;
