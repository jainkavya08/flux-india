-- ==========================================================
-- FLUX - BOM Submission Table Migration
-- Adds Country, State, Timezone, Segment, and Product Columns
-- Safe for Hostinger phpMyAdmin (preserves all existing data)
-- ==========================================================

ALTER TABLE `bom_submissions`
  ADD COLUMN `country` VARCHAR(100) DEFAULT NULL AFTER `phone`,
  ADD COLUMN `state` VARCHAR(100) DEFAULT NULL AFTER `country`,
  ADD COLUMN `timezone` VARCHAR(100) DEFAULT NULL AFTER `state`,
  ADD COLUMN `segment` VARCHAR(100) DEFAULT NULL AFTER `timezone`,
  ADD COLUMN `product` VARCHAR(255) DEFAULT NULL AFTER `segment`;

ALTER TABLE `bom_otp_challenges`
  ADD COLUMN `country` VARCHAR(100) DEFAULT NULL AFTER `phone`,
  ADD COLUMN `state` VARCHAR(100) DEFAULT NULL AFTER `country`,
  ADD COLUMN `timezone` VARCHAR(100) DEFAULT NULL AFTER `state`,
  ADD COLUMN `segment` VARCHAR(100) DEFAULT NULL AFTER `timezone`,
  ADD COLUMN `product` VARCHAR(255) DEFAULT NULL AFTER `segment`;

-- Add indexing for high performance admin filtering
CREATE INDEX `idx_bom_country` ON `bom_submissions` (`country`);
CREATE INDEX `idx_bom_segment` ON `bom_submissions` (`segment`);

