const express = require('express');
const { body } = require('express-validator');
const bundlesController = require('./bundles.controller');
const { authenticate } = require('../../middlewares/auth.middleware');
const requireAdmin = require('../../middlewares/admin.middleware');
const { apiLimiter } = require('../../middlewares/rateLimit.middleware');
const { checkValidation } = require('../../middlewares/validation.middleware');

const router = express.Router();

/**
 * @swagger
 * /api/bundles:
 *   get:
 *     summary: Liste des bundles (combos)
 *     tags: [Bundles]
 *     security: []
 *     parameters:
 *       - in: query
 *         name: activeOnly
 *         schema: { type: boolean, default: true }
 *         description: Filtrer seulement les bundles actifs
 *     responses:
 *       200:
 *         description: Liste des bundles avec leurs produits
 */
router.get('/', apiLimiter, bundlesController.getBundles);

/**
 * @swagger
 * /api/bundles/{id}:
 *   get:
 *     summary: Détails d'un bundle
 *     tags: [Bundles]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Détails du bundle avec produits
 */
router.get('/:id', apiLimiter, bundlesController.getBundleById);

/**
 * @swagger
 * /api/bundles/slug/{slug}:
 *   get:
 *     summary: Détails d'un bundle par slug
 *     tags: [Bundles]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Détails du bundle avec produits
 */
router.get('/slug/:slug', apiLimiter, bundlesController.getBundleBySlug);

/**
 * @swagger
 * /api/bundles/check:
 *   post:
 *     summary: Vérifier les bundles applicables au panier
 *     tags: [Bundles]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           example:
 *             cartItems:
 *               - productId: "prod1"
 *                 quantity: 1
 *                 product: { price: 25000 }
 *     responses:
 *       200:
 *         description: Liste des bundles applicables avec réduction calculée
 */
router.post('/check', apiLimiter, bundlesController.checkApplicableBundles);

/**
 * @swagger
 * /api/bundles:
 *   post:
 *     summary: Créer un bundle (Admin)
 *     tags: [Bundles]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           example:
 *             name: "Look complet été"
 *             slug: "look-complet-ete"
 *             description: "Robe + sandales + sac pour un look parfait"
 *             discountType: "PERCENTAGE"
 *             discountValue: 15
 *             minProducts: 2
 *             items:
 *               - productId: "prod1"
 *                 quantity: 1
 *               - productId: "prod2"
 *                 quantity: 1
 *     responses:
 *       201:
 *         description: Bundle créé
 */
router.post('/', authenticate, requireAdmin,
  body('name').notEmpty(),
  body('slug').notEmpty(),
  body('discountType').isIn(['PERCENTAGE', 'FIXED']),
  body('discountValue').isInt({ min: 0 }),
  body('minProducts').optional().isInt({ min: 1 }),
  body('items').isArray(),
  checkValidation,
  bundlesController.createBundle
);

/**
 * @swagger
 * /api/bundles/{id}:
 *   put:
 *     summary: Modifier un bundle (Admin)
 *     tags: [Bundles]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           example:
 *             name: "Look complet été v2"
 *     responses:
 *       200:
 *         description: Bundle modifié
 */
router.put('/:id', authenticate, requireAdmin,
  body('name').optional().notEmpty(),
  body('slug').optional().notEmpty(),
  body('discountType').optional().isIn(['PERCENTAGE', 'FIXED']),
  body('discountValue').optional().isInt({ min: 0 }),
  checkValidation,
  bundlesController.updateBundle
);

/**
 * @swagger
 * /api/bundles/{id}:
 *   delete:
 *     summary: Supprimer un bundle (Admin)
 *     tags: [Bundles]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204:
 *         description: Supprimé
 */
router.delete('/:id', authenticate, requireAdmin, bundlesController.deleteBundle);

module.exports = router;
