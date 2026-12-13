-- Demandes de commande (panier "sur demande", sans paiement en ligne)

CREATE TABLE `Country` (
  `id` VARCHAR(191) NOT NULL,
  `code` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'on_request',
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `Country_code_key`(`code`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `City` (
  `id` VARCHAR(191) NOT NULL,
  `countryId` VARCHAR(191) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  FOREIGN KEY (`countryId`) REFERENCES `Country`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  UNIQUE INDEX `City_countryId_name_key`(`countryId`, `name`),
  INDEX `City_countryId_idx`(`countryId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `OrderRequest` (
  `id` VARCHAR(191) NOT NULL,
  `number` VARCHAR(191) NOT NULL,
  `status` VARCHAR(191) NOT NULL DEFAULT 'sent',
  `userId` VARCHAR(191) NULL,
  `sessionId` VARCHAR(191) NULL,
  `customerName` VARCHAR(191) NOT NULL,
  `phone` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NULL,
  `message` TEXT NULL,
  `consentAt` DATETIME(3) NOT NULL,
  `countryCode` VARCHAR(191) NOT NULL,
  `countryName` VARCHAR(191) NOT NULL,
  `cityName` VARCHAR(191) NULL,
  `currency` VARCHAR(191) NOT NULL DEFAULT 'XOF',
  `subtotal` INTEGER NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `stockReleasedAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `OrderRequest_number_key`(`number`),
  INDEX `OrderRequest_status_idx`(`status`),
  INDEX `OrderRequest_expiresAt_idx`(`expiresAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `OrderRequestItem` (
  `id` VARCHAR(191) NOT NULL,
  `orderRequestId` VARCHAR(191) NOT NULL,
  `productId` VARCHAR(191) NULL,
  `variantId` VARCHAR(191) NULL,
  `productName` VARCHAR(191) NOT NULL,
  `variantLabel` VARCHAR(191) NULL,
  `price` INTEGER NOT NULL,
  `quantity` INTEGER NOT NULL,
  `imageUrl` VARCHAR(191) NULL,
  FOREIGN KEY (`orderRequestId`) REFERENCES `OrderRequest`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX `OrderRequestItem_orderRequestId_idx`(`orderRequestId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `OrderRequest`
  ADD CONSTRAINT `OrderRequest_userId_fkey`
  FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- ─── Données initiales ──────────────────────────────────────────────────────
-- Pays directs (livrables depuis Dakar via expéditeurs connus) + villes.
-- Sénégal : service direct, villes alignées sur les destinations du checkout.
-- CEDEAO (routier) : Mali, Burkina Faso, Guinée, Côte d'Ivoire, Mauritanie.
-- Afrique centrale (maritime) : Cameroun, Gabon, Congo-Brazzaville.
-- Autres : sur demande + champ "Autres" pour les pays non listés.

INSERT INTO `Country` (`id`, `code`, `name`, `status`, `isActive`, `createdAt`, `updatedAt`) VALUES
  -- Sénégal
  ('seed-country-sn', 'SN', 'Sénégal', 'direct', true, NOW(3), NOW(3)),
  -- CEDEAO (routier depuis Dakar)
  ('seed-country-ml', 'ML', 'Mali', 'direct', true, NOW(3), NOW(3)),
  ('seed-country-bf', 'BF', 'Burkina Faso', 'direct', true, NOW(3), NOW(3)),
  ('seed-country-gn', 'GN', 'Guinée', 'direct', true, NOW(3), NOW(3)),
  ('seed-country-ci', 'CI', 'Côte d\'Ivoire', 'direct', true, NOW(3), NOW(3)),
  ('seed-country-mr', 'MR', 'Mauritanie', 'direct', true, NOW(3), NOW(3)),
  ('seed-country-gm', 'GM', 'Gambie', 'direct', true, NOW(3), NOW(3)),
  ('seed-country-gh', 'GH', 'Ghana', 'direct', true, NOW(3), NOW(3)),
  ('seed-country-tg', 'TG', 'Togo', 'direct', true, NOW(3), NOW(3)),
  ('seed-country-bj', 'BJ', 'Bénin', 'direct', true, NOW(3), NOW(3)),
  ('seed-country-ne', 'NE', 'Niger', 'direct', true, NOW(3), NOW(3)),
  ('seed-country-gw', 'GW', 'Guinée-Bissau', 'direct', true, NOW(3), NOW(3)),
  -- Afrique centrale (maritime)
  ('seed-country-cm', 'CM', 'Cameroun', 'direct', true, NOW(3), NOW(3)),
  ('seed-country-ga', 'GA', 'Gabon', 'direct', true, NOW(3), NOW(3)),
  ('seed-country-cg', 'CG', 'Congo-Brazzaville', 'direct', true, NOW(3), NOW(3)),
  -- Autres pays accessibles
  ('seed-country-cv', 'CV', 'Cap-Vert', 'direct', true, NOW(3), NOW(3)),
  ('seed-country-ma', 'MA', 'Maroc', 'direct', true, NOW(3), NOW(3)),
  -- Autres (sur demande)
  ('seed-country-cd', 'CD', 'RD Congo', 'on_request', true, NOW(3), NOW(3)),
  ('seed-country-td', 'TD', 'Tchad', 'on_request', true, NOW(3), NOW(3)),
  ('seed-country-gq', 'GQ', 'Guinée équatoriale', 'on_request', true, NOW(3), NOW(3));

INSERT INTO `City` (`id`, `countryId`, `name`, `isActive`, `createdAt`) VALUES
  -- Sénégal
  ('seed-city-sn-01', 'seed-country-sn', 'Dakar', true, NOW(3)),
  ('seed-city-sn-02', 'seed-country-sn', 'Pikine', true, NOW(3)),
  ('seed-city-sn-03', 'seed-country-sn', 'Guédiawaye', true, NOW(3)),
  ('seed-city-sn-04', 'seed-country-sn', 'Rufisque', true, NOW(3)),
  ('seed-city-sn-05', 'seed-country-sn', 'Thiès', true, NOW(3)),
  ('seed-city-sn-06', 'seed-country-sn', 'Mbour', true, NOW(3)),
  ('seed-city-sn-07', 'seed-country-sn', 'Saly', true, NOW(3)),
  ('seed-city-sn-08', 'seed-country-sn', 'Kaolack', true, NOW(3)),
  ('seed-city-sn-09', 'seed-country-sn', 'Ziguinchor', true, NOW(3)),
  ('seed-city-sn-10', 'seed-country-sn', 'Saint-Louis', true, NOW(3)),
  ('seed-city-sn-11', 'seed-country-sn', 'Touba', true, NOW(3)),
  ('seed-city-sn-12', 'seed-country-sn', 'Diourbel', true, NOW(3)),
  ('seed-city-sn-13', 'seed-country-sn', 'Tambacounda', true, NOW(3)),
  ('seed-city-sn-14', 'seed-country-sn', 'Kolda', true, NOW(3)),
  ('seed-city-sn-15', 'seed-country-sn', 'Louga', true, NOW(3)),
  ('seed-city-sn-16', 'seed-country-sn', 'Fatick', true, NOW(3)),
  ('seed-city-sn-17', 'seed-country-sn', 'Kédougou', true, NOW(3)),
  ('seed-city-sn-18', 'seed-country-sn', 'Matam', true, NOW(3)),
  ('seed-city-sn-19', 'seed-country-sn', 'Sédhiou', true, NOW(3)),
  -- Mali
  ('seed-city-ml-01', 'seed-country-ml', 'Bamako', true, NOW(3)),
  -- Burkina Faso
  ('seed-city-bf-01', 'seed-country-bf', 'Ouagadougou', true, NOW(3)),
  -- Guinée
  ('seed-city-gn-01', 'seed-country-gn', 'Conakry', true, NOW(3)),
  -- Côte d'Ivoire
  ('seed-city-ci-01', 'seed-country-ci', 'Abidjan', true, NOW(3)),
  -- Mauritanie
  ('seed-city-mr-01', 'seed-country-mr', 'Nouakchott', true, NOW(3)),
  -- Gambie
  ('seed-city-gm-01', 'seed-country-gm', 'Banjul', true, NOW(3)),
  -- Ghana
  ('seed-city-gh-01', 'seed-country-gh', 'Accra', true, NOW(3)),
  -- Togo
  ('seed-city-tg-01', 'seed-country-tg', 'Lomé', true, NOW(3)),
  -- Bénin
  ('seed-city-bj-01', 'seed-country-bj', 'Cotonou', true, NOW(3)),
  -- Cameroun
  ('seed-city-cm-01', 'seed-country-cm', 'Douala', true, NOW(3)),
  ('seed-city-cm-02', 'seed-country-cm', 'Yaoundé', true, NOW(3)),
  -- Gabon
  ('seed-city-ga-01', 'seed-country-ga', 'Libreville', true, NOW(3)),
  -- Congo-Brazzaville
  ('seed-city-cg-01', 'seed-country-cg', 'Pointe-Noire', true, NOW(3)),
  ('seed-city-cg-02', 'seed-country-cg', 'Brazzaville', true, NOW(3)),
  -- Niger
  ('seed-city-ne-01', 'seed-country-ne', 'Niamey', true, NOW(3)),
  -- Guinée-Bissau
  ('seed-city-gw-01', 'seed-country-gw', 'Bissau', true, NOW(3)),
  -- Cap-Vert
  ('seed-city-cv-01', 'seed-country-cv', 'Praia', true, NOW(3)),
  ('seed-city-cv-02', 'seed-country-cv', 'Mindelo', true, NOW(3)),
  -- Maroc
  ('seed-city-ma-01', 'seed-country-ma', 'Casablanca', true, NOW(3)),
  ('seed-city-ma-02', 'seed-country-ma', 'Rabat', true, NOW(3)),
  ('seed-city-ma-03', 'seed-country-ma', 'Marrakech', true, NOW(3));
