const prisma = require('../../config/database');

async function getBundles(query = {}) {
  const { activeOnly = 'true' } = query;
  const now = new Date();

  const where = {};
  if (activeOnly === 'true') {
    where.isActive = true;
    where.OR = [
      { startDate: null },
      { startDate: { lte: now } },
    ];
    where.AND = [
      { endDate: null },
      { endDate: { gte: now } },
    ];
  }

  return prisma.bundle.findMany({
    where,
    include: {
      items: {
        include: {
          product: {
            include: {
              images: true,
              category: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

async function getBundleById(id) {
  return prisma.bundle.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          product: {
            include: {
              images: true,
              category: true,
            },
          },
        },
      },
    },
  });
}

async function getBundleBySlug(slug) {
  return prisma.bundle.findUnique({
    where: { slug },
    include: {
      items: {
        include: {
          product: {
            include: {
              images: true,
              category: true,
            },
          },
        },
      },
    },
  });
}

async function createBundle(data) {
  const { items, ...bundleData } = data;
  return prisma.bundle.create({
    data: {
      ...bundleData,
      items: {
        create: items.map(item => ({
          productId: item.productId,
          quantity: item.quantity || 1,
        })),
      },
    },
    include: {
      items: {
        include: {
          product: true,
        },
      },
    },
  });
}

async function updateBundle(id, data) {
  const { items, ...bundleData } = data;

  // Si des items sont fournis, les remplacer
  if (items) {
    await prisma.bundleItem.deleteMany({ where: { bundleId: id } });
  }

  return prisma.bundle.update({
    where: { id },
    data: {
      ...bundleData,
      ...(items && {
        items: {
          create: items.map(item => ({
            productId: item.productId,
            quantity: item.quantity || 1,
          })),
        },
      }),
    },
    include: {
      items: {
        include: {
          product: true,
        },
      },
    },
  });
}

async function deleteBundle(id) {
  return prisma.bundle.delete({ where: { id } });
}

async function calculateBundleDiscount(cartItems, bundle) {
  const { discountType, discountValue, minProducts, items: bundleItems } = bundle;

  // Trouver les produits du bundle dans le panier
  const matchedProducts = bundleItems.filter(bundleItem => {
    return cartItems.some(cartItem => cartItem.productId === bundleItem.productId);
  });

  // Vérifier si le nombre minimum de produits est atteint
  if (matchedProducts.length < minProducts) {
    return { applicable: false, discount: 0 };
  }

  // Calculer le total des produits du bundle dans le panier
  const bundleTotal = matchedProducts.reduce((sum, bundleItem) => {
    const cartItem = cartItems.find(ci => ci.productId === bundleItem.productId);
    const quantity = Math.min(cartItem.quantity, bundleItem.quantity);
    return sum + (cartItem.product.price * quantity);
  }, 0);

  // Calculer la réduction
  let discount = 0;
  if (discountType === 'PERCENTAGE') {
    discount = Math.round(bundleTotal * (discountValue / 100));
  } else {
    discount = discountValue;
  }

  return {
    applicable: true,
    discount,
    originalTotal: bundleTotal,
    finalTotal: bundleTotal - discount,
  };
}

async function getApplicableBundles(cartItems) {
  const activeBundles = await getBundles({ activeOnly: 'true' });
  const applicableBundles = [];

  for (const bundle of activeBundles) {
    const result = await calculateBundleDiscount(cartItems, bundle);
    if (result.applicable) {
      applicableBundles.push({
        bundle,
        ...result,
      });
    }
  }

  // Trier par réduction la plus élevée
  applicableBundles.sort((a, b) => b.discount - a.discount);

  return applicableBundles;
}

module.exports = {
  getBundles,
  getBundleById,
  getBundleBySlug,
  createBundle,
  updateBundle,
  deleteBundle,
  calculateBundleDiscount,
  getApplicableBundles,
};
