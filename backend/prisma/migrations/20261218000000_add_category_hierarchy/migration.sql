-- AlterTable
ALTER TABLE `Category` ADD COLUMN `parentId` VARCHAR(191) NULL,
    ADD COLUMN `themeColor` VARCHAR(191) NULL,
    ADD COLUMN `description` TEXT NULL,
    ADD INDEX `Category_parentId_fkey`(`parentId`);

-- AddForeignKey
ALTER TABLE `Category` ADD CONSTRAINT `Category_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `Category`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
