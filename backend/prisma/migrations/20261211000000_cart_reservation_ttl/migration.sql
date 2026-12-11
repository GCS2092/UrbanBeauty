-- Réservation panier avec durée de vie (style vente privée)
ALTER TABLE `Product`
  ADD COLUMN `reservationMinutes` INTEGER NULL;

ALTER TABLE `CartItem`
  ADD COLUMN `reservedQty` INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN `expiresAt` DATETIME(3) NULL,
  ADD COLUMN `reminderSentAt` DATETIME(3) NULL;

CREATE INDEX `CartItem_expiresAt_idx` ON `CartItem`(`expiresAt`);
