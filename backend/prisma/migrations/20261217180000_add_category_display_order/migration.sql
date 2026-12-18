-- Migration: Add displayOrder and bannerUrl to Category
-- Date: 2024-12-17

ALTER TABLE `Category` ADD COLUMN `bannerUrl` TEXT NULL AFTER `imageUrl`;
ALTER TABLE `Category` ADD COLUMN `displayOrder` INT NOT NULL DEFAULT 0 AFTER `bannerUrl`;
