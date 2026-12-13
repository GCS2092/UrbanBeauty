const express = require('express');
const { param, body } = require('express-validator');
const { authenticate } = require('../../middlewares/auth.middleware');
const requireAdmin = require('../../middlewares/admin.middleware');
const catalogService = require('./catalog.service');
const { checkValidation } = require('../../middlewares/validation.middleware');

const router = express.Router();

router.use(authenticate, requireAdmin);

// GET /api/admin/catalog — pays + villes (gestion)
router.get('/', async (req, res, next) => {
  try {
    res.json(await catalogService.listCountriesAdmin());
  } catch (error) {
    next(error);
  }
});

// POST /api/admin/catalog/countries
router.post(
  '/countries',
  body('code').trim().isLength({ min: 2, max: 2 }).withMessage('Code ISO 2 lettres requis'),
  body('name').trim().notEmpty().withMessage('Nom requis'),
  body('status').optional().isIn(['direct', 'on_request']),
  checkValidation,
  async (req, res, next) => {
    try {
      const country = await catalogService.createCountry(req.body);
      res.status(201).json(country);
    } catch (error) {
      next(error);
    }
  }
);

// PATCH /api/admin/catalog/countries/:id
router.patch(
  '/countries/:id',
  param('id').notEmpty(),
  body('name').optional().trim().notEmpty(),
  body('status').optional().isIn(['direct', 'on_request']),
  body('isActive').optional().isBoolean(),
  checkValidation,
  async (req, res, next) => {
    try {
      const country = await catalogService.updateCountry(req.params.id, req.body);
      res.json(country);
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/admin/catalog/countries/:id/cities
router.post(
  '/countries/:id/cities',
  param('id').notEmpty(),
  body('name').trim().notEmpty().withMessage('Nom de la ville requis'),
  body('deliveryFee').optional({ nullable: true }).isInt({ min: 0 }),
  body('etaLabel').optional({ nullable: true }).isString().isLength({ max: 191 }),
  body('description').optional({ nullable: true }).isString().isLength({ max: 191 }),
  checkValidation,
  async (req, res, next) => {
    try {
      const city = await catalogService.createCity(
        req.params.id,
        req.body.name,
        req.body.deliveryFee,
        req.body.etaLabel,
        req.body.description
      );
      res.status(201).json(city);
    } catch (error) {
      next(error);
    }
  }
);

// PATCH /api/admin/catalog/cities/:id
router.patch(
  '/cities/:id',
  param('id').notEmpty(),
  body('name').optional().trim().notEmpty(),
  body('description').optional({ nullable: true }).isString().isLength({ max: 191 }),
  body('deliveryFee').optional({ nullable: true }).isInt({ min: 0 }),
  body('etaLabel').optional({ nullable: true }).isString().isLength({ max: 191 }),
  body('isActive').optional().isBoolean(),
  checkValidation,
  async (req, res, next) => {
    try {
      const city = await catalogService.updateCity(req.params.id, req.body);
      res.json(city);
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/admin/catalog/cities/:id
router.delete(
  '/cities/:id',
  param('id').notEmpty(),
  checkValidation,
  async (req, res, next) => {
    try {
      await catalogService.deleteCity(req.params.id);
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
