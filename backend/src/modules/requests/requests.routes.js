const express = require('express');
const { body, param } = require('express-validator');
const requestsService = require('./requests.service');
const { checkValidation } = require('../../middlewares/validation.middleware');
const { orderCreationLimiter } = require('../../middlewares/rateLimit.middleware');

const router = express.Router();

// POST /api/requests — envoi d'une demande de commande (panier → snapshot)
router.post(
  '/',
  orderCreationLimiter,
  body('customerName').trim().isLength({ min: 2, max: 120 }).withMessage('Nom requis'),
  body('phone').trim().isLength({ min: 8, max: 20 }).withMessage('Téléphone requis'),
  body('email').optional({ checkFalsy: true }).isEmail().withMessage('E-mail invalide'),
  body('countryCode').trim().isLength({ min: 2, max: 2 }).withMessage('Pays requis'),
  body('cityId').optional().isString(),
  body('cityName').optional().isString().isLength({ max: 120 }),
  body('message').optional().isString().isLength({ max: 2000 }),
  body('consent').equals(true, { message: 'Consentement requis' }),
  body('userId').optional().isString(),
  body('sessionId').optional().isString(),
  body('website').optional().isString(), // honeypot
  checkValidation,
  async (req, res, next) => {
    try {
      const request = await requestsService.submitOrderRequest(req.body);
      res.status(201).json({
        number: request.number,
        status: request.status,
        expiresAt: request.expiresAt,
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/requests/:number — suivi public d'une demande (page de confirmation)
router.get(
  '/:number',
  param('number').trim().isLength({ min: 5, max: 30 }),
  checkValidation,
  async (req, res, next) => {
    try {
      const request = await requestsService.getRequestByNumber(req.params.number);
      // Surface publique limitée : pas de téléphone/e-mail du client.
      res.json({
        number: request.number,
        status: request.status,
        createdAt: request.createdAt,
        expiresAt: request.expiresAt,
        countryName: request.countryName,
        cityName: request.cityName,
        currency: request.currency,
        subtotal: request.subtotal,
        items: request.items.map((i) => ({
          productName: i.productName,
          variantLabel: i.variantLabel,
          quantity: i.quantity,
          price: i.price,
        })),
      });
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
