-- Infos de livraison par ville (cartes de destination)
ALTER TABLE `City`
  ADD COLUMN `description` VARCHAR(191) NULL,
  ADD COLUMN `deliveryFee` INTEGER NULL,
  ADD COLUMN `etaLabel` VARCHAR(191) NULL;