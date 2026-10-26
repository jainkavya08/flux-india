-- ==========================================================
-- FLUX India Database Migration: BOM OTP Verification Challenges
-- Run this on Hostinger MySQL / phpMyAdmin if not auto-created
-- ==========================================================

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
