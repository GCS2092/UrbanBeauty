const express = require('express');
const { body } = require('express-validator');
const categoriesController = require('./categories.controller');
const { authenticate } = require('../../middlewares/auth.middleware');
const requireAdmin = require('../../middlewares/admin.middleware');
const { apiLimiter } = require('../../middlewares/rateLimit.middleware');
const { checkValidation } = require('../../middlewares/validation.middleware');

const router = express.Router();

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const categoryFieldRules = [
  body('themeColor').optional({ checkFalsy: true }).matches(HEX_COLOR).withMessage('Couleur thème invalide (ex: #e11d48)'),
  body('bannerUrl').optional({ checkFalsy: true }).isString().isLength({ max: 2000 }),
  body('imageUrl').optional({ checkFalsy: true }).isString().isLength({ max: 2000 }),
  body('parentId').optional({ checkFalsy: true }).isString(),
  body('displayOrder').optional({ checkFalsy: true }).isInt({ min: 0, max: 9999 }),
];

/**
 * @swagger
 * /api/categories:
 *   get:
 *     summary: Liste des catégories
 *     tags: [Catégories]
 *     security: []
 *     parameters:
 *       - in: query
 *         name: parentId
 *         schema: { type: string }
 *         description: Filtrer par catégorie parent (sous-catégories)
 *       - in: query
 *         name: includeChildren
 *         schema: { type: boolean, default: true }
 *         description: Inclure les sous-catégories
 *     responses:
 *       200:
 *         description: Liste des catégories
 */
// Vue admin : arbre complet, y compris inactives (declaree avant '/:id')
router.get('/admin/tree', authenticate, requireAdmin, async (req, res, next) => {
  try {
    res.json(await require('./categories.service').getAdminTree());
  } catch (error) {
    next(error);
  }
});

// Liste a plat pour les formulaires (declaree avant '/:id')
router.get('/flat', apiLimiter, async (req, res, next) => {
  try {
    res.json(await require('./categories.service').getFlat());
  } catch (error) {
    next(error);
  }
});

router.get('/', apiLimiter, categoriesController.getCategories);

/**
 * @swagger
 * /api/categories/{id}:
 *   get:
 *     summary: Détails d'une catégorie
 *     tags: [Catégories]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Détails de la catégorie avec parent et enfants
 */
router.get('/:id', apiLimiter, categoriesController.getCategoryById);

/**
 * @swagger
 * /api/categories/slug/{slug}:
 *   get:
 *     summary: Détails d'une catégorie par slug
 *     tags: [Catégories]
 *     security: []
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Détails de la catégorie avec parent et enfants
 */
router.get('/slug/:slug', apiLimiter, categoriesController.getCategoryBySlug);

/**
 * @swagger
 * /api/categories:
 *   post:
 *     summary: Créer une catégorie (Admin)
 *     tags: [Catégories]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           example:
 *             name: Robes
 *             slug: robes
 *             imageUrl: https://example.com/image.jpg
 *     responses:
 *       201:
 *         description: Catégorie créée
 */
router.post('/', authenticate, requireAdmin,
  body('name').notEmpty(),
  body('slug').notEmpty(),
  ...categoryFieldRules,
  checkValidation,
  categoriesController.createCategory
);

/**
 * @swagger
 * /api/categories/{id}:
 *   put:
 *     summary: Modifier une catégorie (Admin)
 *     tags: [Catégories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           example:
 *             name: Robes Africaines
 *     responses:
 *       200:
 *         description: Catégorie modifiée
 */
router.put('/:id', authenticate, requireAdmin,
  body('name').optional().notEmpty(),
  body('slug').optional().notEmpty(),
  ...categoryFieldRules,
  checkValidation,
  categoriesController.updateCategory
);

/**
 * @swagger
 * /api/categories/{id}:
 *   delete:
 *     summary: Supprimer une catégorie (Admin)
 *     tags: [Catégories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204:
 *         description: Supprimée
 */
router.delete('/:id', authenticate, requireAdmin, categoriesController.deleteCategory);

module.exports = router;