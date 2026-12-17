'use strict';
const router = require('express').Router();
const prisma = require('../../config/database');
const { normalizeCode } = require('./geo.context');

// Pourquoi un produit est invisible dans un pays (null = visible)
function reason(p, code) {
  if (!p.isActive) return 'Masqué';
  if (p.status !== 'PUBLISHED') return 'Non publié';
  if (p.blocked.includes(code)) return 'Bloqué dans ce pays';
  if (p.allowed.length && !p.allowed.includes(code)) return 'Réservé à d’autres pays';
  return null;
}

// Historique : chaque modification reussie va dans le journal d'audit
router.use((req, res, next) => {
  if (req.method === 'PUT') {
    const action = 'GEO ' + req.path;
    const body = req.body;
    res.on('finish', () => {
      if (res.statusCode >= 300) return;
      prisma.auditLog.create({
        data: { userId: req.user && req.user.id, action, module: 'geo', entityType: 'Product', newValue: body, ip: req.ip },
      }).catch((e) => console.error('[geo] audit:', e.message));
    });
  }
  next();
});

router.get('/report', async (req, res, next) => {
  try {
    const code = normalizeCode(req.query.country) || 'SN';
    const rows = await prisma.product.findMany({
      select: {
        id: true, name: true, isActive: true, status: true,
        countries: { select: { country: { select: { code: true } } } },
        blockedCountries: { select: { code: true } },
        category: { select: { blockedCountries: { select: { code: true } } } },
      },
      orderBy: { name: 'asc' },
    });
    res.json(rows.map((r) => {
      const p = {
        id: r.id, name: r.name, isActive: r.isActive, status: r.status,
        allowed: r.countries.map((c) => c.country.code),
        blocked: [...new Set([...r.blockedCountries, ...r.category.blockedCountries].map((b) => b.code))],
      };
      return { ...p, reason: reason(p, code) };
    }));
  } catch (e) {
    next(e);
  }
});

router.get('/categories', async (req, res, next) => {
  try {
    const rows = await prisma.category.findMany({
      select: { id: true, name: true, blockedCountries: { select: { code: true } }, _count: { select: { products: true } } },
      orderBy: { name: 'asc' },
    });
    res.json(rows.map((c) => ({ id: c.id, name: c.name, count: c._count.products, codes: c.blockedCountries.map((b) => b.code) })));
  } catch (e) {
    next(e);
  }
});

router.put('/categories/:id', async (req, res, next) => {
  try {
    const codes = req.body && req.body.countryCodes;
    if (!Array.isArray(codes) || !codes.every((c) => /^[A-Z]{2}$/.test(c))) {
      return res.status(400).json({ message: 'Codes pays invalides.' });
    }
    const categoryId = req.params.id;
    await prisma.$transaction([
      prisma.categoryBlockedCountry.deleteMany({ where: { categoryId } }),
      prisma.categoryBlockedCountry.createMany({ data: codes.map((code) => ({ categoryId, code })), skipDuplicates: true }),
    ]);
    res.json({ updated: codes.length });
  } catch (e) {
    next(e);
  }
});

router.reason = reason;
module.exports = router;