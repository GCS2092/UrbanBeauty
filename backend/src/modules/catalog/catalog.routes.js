const express = require('express');
const { query } = require('express-validator');
const catalogService = require('./catalog.service');
const { checkValidation } = require('../../middlewares/validation.middleware');
const { apiLimiter } = require('../../middlewares/rateLimit.middleware');

const router = express.Router();

// GET /api/catalog/countries — pays actifs (code ISO, nom, status)
router.get('/countries', apiLimiter, async (req, res, next) => {
  try {
    res.json(await catalogService.listActiveCountries());
  } catch (error) {
    next(error);
  }
});

// GET /api/catalog/cities?country=SN — villes actives du pays
router.get(
  '/cities',
  apiLimiter,
  query('country').notEmpty().withMessage('Paramètre country requis'),
  checkValidation,
  async (req, res, next) => {
    try {
      res.json(await catalogService.listActiveCities(req.query.country));
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
