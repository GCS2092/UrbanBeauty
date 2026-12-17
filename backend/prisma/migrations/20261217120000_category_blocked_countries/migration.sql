CREATE TABLE `CategoryBlockedCountry` (
    `categoryId` VARCHAR(191) NOT NULL,
    `code` VARCHAR(2) NOT NULL,

    PRIMARY KEY (`categoryId`, `code`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `CategoryBlockedCountry` ADD CONSTRAINT `CategoryBlockedCountry_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;