'use strict';

const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const requireAdmin = require('../../middlewares/admin.middleware');
const geoService = require('./geo.service');

const router = express.Router();

router.use(authenticate, requireAdmin);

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

module.exports = router;