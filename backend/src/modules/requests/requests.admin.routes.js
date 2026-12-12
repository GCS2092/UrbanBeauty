const express = require('express');
const { param, body, query } = require('express-validator');
const { authenticate } = require('../../middlewares/auth.middleware');
const requireAdmin = require('../../middlewares/admin.middleware');
const requestsService = require('./requests.service');
const { checkValidation } = require('../../middlewares/validation.middleware');

const router = express.Router();

router.use(authenticate, requireAdmin);

const STATUS_VALUES = ['sent', 'in_discussion', 'confirmed', 'cancelled', 'expired'];

// GET /api/admin/requests?status=&country=
router.get(
  '/',
  query('status').optional().isIn(STATUS_VALUES),
  query('country').optional().isString().isLength({ min: 2, max: 2 }),
  checkValidation,
  async (req, res, next) => {
    try {
      res.json(
        await requestsService.listAdminRequests({
          status: req.query.status,
          countryCode: req.query.country,
        })
      );
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/admin/requests/:id
router.get(
  '/:id',
  param('id').notEmpty(),
  checkValidation,
  async (req, res, next) => {
    try {
      res.json(await requestsService.getAdminRequest(req.params.id));
    } catch (error) {
      next(error);
    }
  }
);

// PATCH /api/admin/requests/:id/status
router.patch(
  '/:id/status',
  param('id').notEmpty(),
  body('status').isIn(STATUS_VALUES).withMessage('Statut invalide'),
  checkValidation,
  async (req, res, next) => {
    try {
      const request = await requestsService.updateRequestStatus(
        req.params.id,
        req.body.status
      );
      res.json(request);
    } catch (error) {
      next(error);
    }
  }
);

module.exports = router;
