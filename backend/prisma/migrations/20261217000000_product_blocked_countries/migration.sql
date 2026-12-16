CREATE TABLE `ProductBlockedCountry` (
    `productId` VARCHAR(191) NOT NULL,
    `code` VARCHAR(2) NOT NULL,

    PRIMARY KEY (`productId`, `code`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ProductBlockedCountry` ADD CONSTRAINT `ProductBlockedCountry_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;