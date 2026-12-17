'use strict';

const prisma = require('../../config/database');
const { parsePagination, buildPaginationResponse } = require('../../utils/pagination.utils');
const { getRequestCountry, normalizeCode } = require('./geo.context');

function isEnabled() {
  return String(process.env.GEO_FILTER_ENABLED || '').trim().toLowerCase() === 'true';
}

function httpError(message, status) {
  const error = new Error(message);
  error.status = status || 400;
  return error;
}

// ---------------------------------------------------------------------------
// Cote boutique : aucune ligne ProductCountry = produit visible partout
// ---------------------------------------------------------------------------

function buildGeoFilter(countryCode) {
  const code = normalizeCode(countryCode);
  if (!isEnabled() || !code) return null;
  return {
    OR: [
      { countries: { none: {} }, blockedCountries: { none: { code } }, category: { blockedCountries: { none: { code } } } },
      { countries: { some: { country: { code } } }, blockedCountries: { none: { code } }, category: { blockedCountries: { none: { code } } } },
    ],
  };
}

function applyGeoFilter(where, countryCode) {
  const filter = buildGeoFilter(countryCode);
  if (!filter) return where;
  const existing = where.AND ? [].concat(where.AND) : [];
  where.AND = [...existing, filter];
  return where;
}

async function isProductAvailableInCountry(productId, countryCode) {
  const code = normalizeCode(countryCode);
  if (!isEnabled() || !code) return true;
  if (await prisma.product.count({ where: { id: productId, category: { blockedCountries: { some: { code } } } } })) return false;
  if (await prisma.productBlockedCountry.count({ where: { productId, code } })) return false;
  const rows = await prisma.productCountry.findMany({
    where: { productId },
    select: { country: { select: { code: true } } },
  });
  if (rows.length === 0) return true;
  return rows.some((row) => row.country.code === code);
}

// Utilise le pays de la requete en cours (AsyncLocalStorage) si aucun pays n'est fourni
async function assertProductsAvailableInCountry(productIds, countryCode) {
  if (productIds && productIds.length) {
    const hiddenCount = await prisma.product.count({ where: { id: { in: productIds }, isActive: false } });
    if (hiddenCount) throw httpError('Un produit de votre panier n\'est plus disponible.', 400);
  }
  const code = normalizeCode(countryCode === undefined ? getRequestCountry() : countryCode);
  if (!isEnabled() || !code || !productIds || productIds.length === 0) return;

  const byCategory = await prisma.product.findFirst({
    where: { id: { in: productIds }, category: { blockedCountries: { some: { code } } } },
    select: { name: true },
  });
  if (byCategory) throw httpError('Le produit ' + byCategory.name + ' n\'est pas disponible dans votre pays.', 400);

  const blocked = await prisma.productBlockedCountry.findFirst({
    where: { productId: { in: productIds }, code },
    select: { product: { select: { name: true } } },
  });
  if (blocked) throw httpError('Le produit ' + blocked.product.name + ' n\'est pas disponible dans votre pays.', 400);

  const rows = await prisma.productCountry.findMany({
    where: { productId: { in: productIds } },
    select: {
      productId: true,
      country: { select: { code: true } },
      product: { select: { name: true } },
    },
  });

  const allowed = new Map();
  for (const row of rows) {
    if (!allowed.has(row.productId)) {
      allowed.set(row.productId, { name: row.product.name, codes: new Set() });
    }
    allowed.get(row.productId).codes.add(row.country.code);
  }

  for (const entry of allowed.values()) {
    if (!entry.codes.has(code)) {
      throw httpError('Le produit \u00ab ' + entry.name + ' \u00bb n\'est pas disponible dans votre pays.', 400);
    }
  }
}

// ---------------------------------------------------------------------------
// Cote admin
// ---------------------------------------------------------------------------

const PRODUCT_SELECT = {
  id: true,
  name: true,
  slug: true,
  status: true,
  isActive: true,
  blockedCountries: { select: { code: true } },
  countries: { select: { country: { select: { code: true, name: true } } } },
};

function toView(product) {
  const countries = (product.countries || []).map((pc) => ({
    code: pc.country.code,
    name: pc.country.name,
  }));
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    status: product.status,
    isActive: product.isActive,
    blocked: (product.blockedCountries || []).map((b) => b.code),
    restricted: countries.length > 0,
    countries,
  };
}

async function resolveCountries(codes) {
  const list = [...new Set((codes || []).map((c) => normalizeCode(c)))];
  if (list.some((c) => !c)) throw httpError('Code pays invalide (2 lettres attendues).', 400);
  if (list.length === 0) return [];
  const countries = await prisma.country.findMany({
    where: { code: { in: list } },
    select: { id: true, code: true },
  });
  const missing = list.filter((c) => !countries.some((x) => x.code === c));
  if (missing.length > 0) {
    throw httpError('Pays absent(s) du catalogue : ' + missing.join(', ') + '.', 400);
  }
  return countries;
}

async function getProductCountries(productId) {
  const product = await prisma.product.findUnique({ where: { id: productId }, select: PRODUCT_SELECT });
  if (!product) throw httpError('Produit introuvable.', 404);
  return toView(product);
}

// Remplace la liste des pays d'un produit. Liste vide = disponible partout.
async function setProductCountries(productId, codes) {
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
  if (!product) throw httpError('Produit introuvable.', 404);
  const countries = await resolveCountries(codes);

  const ops = [prisma.productCountry.deleteMany({ where: { productId } })];
  if (countries.length > 0) {
    ops.push(prisma.productCountry.createMany({
      data: countries.map((c) => ({ productId, countryId: c.id })),
      skipDuplicates: true,
    }));
  }
  await prisma.$transaction(ops);
  return getProductCountries(productId);
}

// mode : set (remplace) | add (ajoute) | remove (retire) | clear (disponible partout)
// Attention : retirer le dernier pays d'un produit le rend disponible partout.
async function bulkUpdate(body) {
  const productIds = body.productIds;
  const mode = body.mode;
  if (!Array.isArray(productIds) || productIds.length === 0) throw httpError('Aucun produit selectionne.', 400);
  if (productIds.length > 500) throw httpError('Maximum 500 produits par operation.', 400);
  if (!['set', 'add', 'remove', 'clear'].includes(mode)) throw httpError('Mode invalide (set, add, remove ou clear).', 400);

  const ids = [...new Set(productIds.map((id) => String(id)))];
  const existing = await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true } });
  const validIds = existing.map((p) => p.id);

  const countries = mode === 'clear' ? [] : await resolveCountries(body.countryCodes);
  if (mode !== 'clear' && countries.length === 0) throw httpError('Choisissez au moins un pays.', 400);

  const combos = validIds.flatMap((productId) => countries.map((c) => ({ productId, countryId: c.id })));
  const ops = [];

  if (mode === 'clear' || mode === 'set') {
    ops.push(prisma.productCountry.deleteMany({ where: { productId: { in: validIds } } }));
  }
  if (mode === 'set' || mode === 'add') {
    ops.push(prisma.productCountry.createMany({ data: combos, skipDuplicates: true }));
  }
  if (mode === 'remove') {
    ops.push(prisma.productCountry.deleteMany({
      where: { productId: { in: validIds }, countryId: { in: countries.map((c) => c.id) } },
    }));
  }

  if (validIds.length > 0) await prisma.$transaction(ops);
  return { mode, updated: validIds.length, skipped: ids.length - validIds.length };
}

async function getOverview() {
  const [totalActive, restricted, groups, countries] = await Promise.all([
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.count({ where: { isActive: true, countries: { some: {} } } }),
    prisma.productCountry.groupBy({ by: ['countryId'], _count: { productId: true } }),
    prisma.country.findMany({
      select: { id: true, code: true, name: true, isActive: true },
      orderBy: { name: 'asc' },
    }),
  ]);
  const counts = new Map(groups.map((g) => [g.countryId, g._count.productId]));
  return {
    filterEnabled: isEnabled(),
    totalActive,
    restricted,
    everywhere: totalActive - restricted,
    countries: countries.map((c) => ({
      code: c.code,
      name: c.name,
      isActive: c.isActive,
      listedProducts: counts.get(c.id) || 0,
    })),
  };
}

async function listProducts(query) {
  const { page, limit, skip } = parsePagination(query);
  const search = String(query.search || '').trim();
  const where = {
    ...(search && { OR: [{ name: { contains: search } }, { slug: { contains: search } }] }),
    ...(query.restricted === 'true' && { countries: { some: {} } }),
    ...(query.restricted === 'false' && { countries: { none: {} } }),
    ...(query.country && { countries: { some: { country: { code: normalizeCode(query.country) || '__' } } } }),
  };

  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, select: PRODUCT_SELECT, orderBy: { name: 'asc' }, skip, take: limit }),
  ]);
  return buildPaginationResponse({ data: rows.map(toView), total, page, limit });
}

module.exports = {
  isEnabled,
  buildGeoFilter,
  applyGeoFilter,
  isProductAvailableInCountry,
  assertProductsAvailableInCountry,
  getProductCountries,
  setProductCountries,
  bulkUpdate,
  getOverview,
  listProducts,
};