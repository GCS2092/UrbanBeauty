const prisma = require('../../config/database');
const { buildProductStoreFilter, resolveStoreIdForCatalog } = require('../stores/store.service');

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

  // Si un storeId est fourni, filtrer par produits actifs dans ce store
  if (storeId) {
    baseWhere.products = {
      some: {
        isActive: true,
        ...buildProductStoreFilter(storeId),
      },
    };
  }

  const categories = await prisma.category.findMany({
    where: baseWhere,
    orderBy: { displayOrder: 'asc' },
    include: includeChildren === 'true' ? {
      children: {
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
      },
    } : undefined,
  });

  return categories;
}

async function getCategoryById(id) {
  return prisma.category.findUnique({
    where: { id },
    include: {
      parent: true,
      children: {
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
      },
    },
  });
}

async function getCategoryBySlug(slug) {
  return prisma.category.findUnique({
    where: { slug },
    include: {
      parent: true,
      children: {
        where: { isActive: true },
        orderBy: { displayOrder: 'asc' },
      },
    },
  });
}

async function createCategory(data) {
  return prisma.category.create({
    data,
    include: {
      parent: true,
      children: true,
    },
  });
}

async function updateCategory(id, data) {
  return prisma.category.update({
    where: { id },
    data,
    include: {
      parent: true,
      children: true,
    },
  });
}

async function deleteCategory(id) {
  return prisma.category.delete({ where: { id } });
}

module.exports = {
  getCategories,
  getCategoryById,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
};
