const express = require('express');
const { param, body } = require('express-validator');
const { authenticate } = require('../../middlewares/auth.middleware');
const requireAdmin = require('../../middlewares/admin.middleware');
const { loadStoreContext } = require('../../middlewares/store.middleware');
const { checkValidation } = require('../../middlewares/validation.middleware');
const cartService = require('./cart.service');

const router = express.Router();

router.use(authenticate, requireAdmin, loadStoreContext);

// Réservations panier actives (countdown en cours côté client)
router.get('/', async (req, res, next) => {
  try {
    const items = await cartService.listActiveReservations(req.storeIds);
    res.json(items);
  } catch (error) {
    next(error);
  }
});

// Libère le stock réservé (l'article reste dans le panier, sans réservation)
router.post(
  '/:itemId/release',
  param('itemId').notEmpty(),
  checkValidation,
  async (req, res, next) => {
    try {
      const item = await cartService.adminReleaseReservation(req.params.itemId);
      res.json(item);
    } catch (error) {
      next(error);
    }
  }
);

// Prolonge la réservation (défaut : durée configurée produit/global)
router.post(
  '/:itemId/extend',
  param('itemId').notEmpty(),
  body('minutes').optional().isInt({ min: 1, max: 1440 }),
  checkValidation,
  async (req, res, next) => {
    try {
      const item = await cartService.adminExtendReservation(
        req.params.itemId,
        req.body.minutes
      );
      res.json(item);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
