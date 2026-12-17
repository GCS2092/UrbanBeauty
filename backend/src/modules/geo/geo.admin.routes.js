'use strict';

const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const requireAdmin = require('../../middlewares/admin.middleware');
const geoService = require('./geo.service');

const router = express.Router();

router.use(authenticate, requireAdmin);
router.use(require('./geo.extra'));

const handle = (fn) => async (req, res, next) => {
  try {
    res.json(await fn(req));
  } catch (error) {
    next(error);
  }
};

// Pays detecte pour la requete en cours + etat du filtrage (outil de test)
router.get('/detect', handle(async (req) => ({
  country: req.geoCountry || null,
  source: req.geoSource || null,
  filterEnabled: geoService.isEnabled(),
})));

router.get('/overview', handle(() => geoService.getOverview()));
router.get('/products', handle((req) => geoService.listProducts(req.query)));
router.get('/products/:id', handle((req) => geoService.getProductCountries(req.params.id)));
router.put('/products/:id', handle((req) => geoService.setProductCountries(req.params.id, req.body && req.body.countryCodes)));
router.put('/bulk', handle((req) => geoService.bulkUpdate(req.body || {})));

// Masquer ou reafficher des produits sur la boutique (champ isActive)
router.put('/visibility', handle(async (req) => {
  const { productIds, isActive } = req.body || {};
  if (!Array.isArray(productIds) || !productIds.length || productIds.length > 500 || typeof isActive !== 'boolean') {
    const error = new Error('Demande invalide.');
    error.status = 400;
    throw error;
  }
  const prisma = require('../../config/database');
  const result = await prisma.product.updateMany({
    where: { id: { in: productIds.map(String) } },
    data: { isActive },
  });
  return { updated: result.count };
}));

// Pays bloques : le produit reste visible partout ailleurs (liste vide = aucun blocage)
router.put('/block', handle(async (req) => {
  const { productIds, countryCodes } = req.body || {};
  const valid = Array.isArray(productIds) && productIds.length > 0 && productIds.length <= 500
    && Array.isArray(countryCodes) && countryCodes.every((c) => /^[A-Z]{2}$/.test(c));
  if (!valid) {
    const error = new Error('Demande invalide.');
    error.status = 400;
    throw error;
  }
  const prisma = require('../../config/database');
  const found = await prisma.product.findMany({ where: { id: { in: productIds.map(String) } }, select: { id: true } });
  const ids = found.map((p) => p.id);
  await prisma.$transaction([
    prisma.productBlockedCountry.deleteMany({ where: { productId: { in: ids } } }),
    prisma.productBlockedCountry.createMany({
      data: ids.flatMap((productId) => countryCodes.map((code) => ({ productId, code }))),
      skipDuplicates: true,
    }),
  ]);
  return { updated: ids.length };
}));

module.exports = router;