const prisma = require('../../config/database');
const { buildProductStoreFilter, resolveStoreIdForCatalog } = require('../stores/store.service');

const NULLABLE = ['parentId', 'imageUrl', 'bannerUrl', 'themeColor', 'description'];
const ALLOWED = ['name', 'slug', 'isActive', 'displayOrder', ...NULLABLE];

function badRequest(message) {
  return Object.assign(new Error(message), { status: 400, statusCode: 400 });
}

// Ne garde que les champs connus, transforme '' en null (sinon parentId '' casse la cle etrangere)
function cleanData(input = {}) {
  const out = {};
  for (const key of ALLOWED) {
    let v = input[key];
    if (v === undefined) continue;
    if (typeof v === 'string') v = v.trim();
    if (NULLABLE.includes(key) && v === '') v = null;
    if (key === 'themeColor' && v) v = v.toLowerCase();
    if (key === 'displayOrder') v = Number.parseInt(v, 10) || 0;
    if (key === 'isActive') v = v === true || v === 'true';
    out[key] = v;
  }
  return out;
}

// 2 niveaux maximum : categorie principale > sous-categorie
async function assertValidParent(id, parentId) {
  if (!parentId) return;
  if (id && parentId === id) throw badRequest('Une catégorie ne peut pas être son propre parent');
  const parent = await prisma.category.findUnique({ where: { id: parentId }, select: { parentId: true } });
  if (!parent) throw badRequest('Catégorie parent introuvable');
  if (parent.parentId) throw badRequest('Deux niveaux maximum : choisissez une catégorie principale comme parent');
  if (id) {
    const kids = await prisma.category.count({ where: { parentId: id } });
    if (kids > 0) throw badRequest('Cette catégorie a des sous-catégories : elle ne peut pas devenir une sous-catégorie');
  }
}

async function getCategories(query = {}) {
  const storeId = await resolveStoreIdForCatalog(query.storeId);
  const { parentId, includeChildren = 'true' } = query;

  const baseWhere = { isActive: true };
  if (parentId) {
    baseWhere.parentId = parentId;
  } else {
    // Par défaut, retourne seulement les catégories principales (sans parent)
    baseWhere.parentId = null;
  }

  // Avec un storeId : la categorie (ou l'une de ses sous-categories) doit avoir des produits actifs
  if (storeId) {
    const productFilter = { some: { isActive: true, status: 'PUBLISHED', ...buildProductStoreFilter(storeId) } };
    baseWhere.OR = [
      { products: productFilter },
      { children: { some: { isActive: true, products: productFilter } } },
    ];
  }

  // Sous-categories : seulement celles qui ont des produits publies (sinon onglets et filtres vides)
  const publishedFilter = { some: { isActive: true, status: 'PUBLISHED', ...(storeId ? buildProductStoreFilter(storeId) : {}) } };

  return prisma.category.findMany({
    where: baseWhere,
    orderBy: { displayOrder: 'asc' },
    include: includeChildren === 'true' ? {
      children: {
        where: { isActive: true, products: publishedFilter },
        orderBy: { displayOrder: 'asc' },
      },
    } : undefined,
  });
}

async function getCategoryById(id) {
  return prisma.category.findUnique({
    where: { id },
    include: {
      parent: true,
      children: { where: { isActive: true }, orderBy: { displayOrder: 'asc' } },
    },
  });
}

async function getCategoryBySlug(slug) {
  return prisma.category.findUnique({
    where: { slug },
    include: {
      parent: true,
      children: { where: { isActive: true }, orderBy: { displayOrder: 'asc' } },
    },
  });
}

async function createCategory(input) {
  const data = cleanData(input);
  await assertValidParent(null, data.parentId);
  return prisma.category.create({ data, include: { parent: true, children: true } });
}

async function updateCategory(id, input) {
  const data = cleanData(input);
  if (data.parentId !== undefined) await assertValidParent(id, data.parentId);
  return prisma.category.update({ where: { id }, data, include: { parent: true, children: true } });
}

async function deleteCategory(id) {
  const [products, kids] = await Promise.all([
    prisma.product.count({ where: { categoryId: id } }),
    prisma.category.count({ where: { parentId: id } }),
  ]);
  if (kids > 0) throw badRequest('Cette catégorie contient des sous-catégories : déplacez-les ou supprimez-les d\'abord');
  if (products > 0) throw badRequest('Cette catégorie contient ' + products + ' produit(s) : déplacez-les ou désactivez la catégorie');
  return prisma.category.delete({ where: { id } });
}

// Vue admin : toutes les categories (actives ou non), sous-categories et nombre de produits
async function getAdminTree() {
  return prisma.category.findMany({
    where: { parentId: null },
    orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    include: {
      _count: { select: { products: true } },
      children: {
        orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
        include: { _count: { select: { products: true } } },
      },
    },
  });
}

// Liste a plat (formulaires produit) : chemin complet + isLeaf (une feuille peut recevoir des produits)
async function getFlat() {
  const rows = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    select: { id: true, name: true, slug: true, parentId: true, isActive: true, themeColor: true, displayOrder: true },
  });
  const byId = new Map(rows.map((c) => [c.id, c]));
  const parents = new Set(rows.map((c) => c.parentId).filter(Boolean));
  return rows.map((c) => ({
    ...c,
    path: c.parentId && byId.get(c.parentId) ? byId.get(c.parentId).name + ' › ' + c.name : c.name,
    isLeaf: !parents.has(c.id),
  }));
}

module.exports = {
  getFlat,
  getAdminTree,
  getCategories,
  getCategoryById,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
};